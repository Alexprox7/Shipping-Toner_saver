/*
 * Context-aware label detection.
 *
 * Renders a PDF page off-screen at an analysis resolution and finds the parts
 * that matter on a shipping label:
 *   1. machine-readable codes (1D barcodes, QR / DataMatrix) from pixel texture;
 *   2. ruling lines (frames, dashed "cut here" lines) that bound the label;
 *   3. ink blocks, classified with the PDF text layer (label words vs
 *      instruction words) to grow the label region without swallowing
 *      instructions.
 * Everything outside the returned "keep" regions can be whitened.
 *
 * All returned coordinates are normalised to the page (0..1, origin top-left,
 * in the page's displayed orientation).
 */
(function (global) {
  'use strict';

  const PX_PER_MM = 7;          // analysis resolution (~178 dpi)
  const MAX_SIDE = 3200;        // safety cap for very large pages
  const INK_LUM = 165;          // luminance below which a pixel is "ink"

  const LABEL_WORDS = [
    'destinatario', 'mittente', 'recipient', 'sender', 'ship to', 'from:', 'to:',
    'odbiorca', 'nadawca', 'destinataire', 'expediteur', 'empfanger', 'absender',
    'remitente', 'tracking', 'spedizione n', 'paczkomat', 'locker', 'punto inpost',
    'peso', 'weight', 'waga', 'colli', 'parcel', 'paczka', 'collo', 'rif', 'ref'
  ];
  const INSTRUCTION_WORDS = [
    // it
    'istruzion', 'come spedire', 'piega', 'ritaglia', 'taglia', 'incolla', 'attacca',
    'stampa', 'passaggio', 'consegna il pacco', 'porta il pacco', 'imballa', 'nastro',
    // en
    'instruction', 'how to', 'step', 'fold', 'cut ', 'attach', 'stick', 'drop off', 'print',
    'tape', 'pack your',
    // pl
    'instrukc', 'krok', 'wydrukuj', 'przyklej', 'zloz', 'zapakuj',
    // fr / es / de / nl
    'etape', 'plier', 'decoup', 'coller', 'imprim', 'paso ', 'doblar', 'recort', 'pegar',
    'anleitung', 'schritt', 'falten', 'ausschneid', 'aufkleb', 'drucken', 'stap ', 'vouw', 'knip'
  ];

  function norm(s) {
    return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }

  // ---------- small geometry helpers (analysis pixel space) ----------
  const box = (x0, y0, x1, y1) => ({ x0, y0, x1, y1 });
  const bw = b => b.x1 - b.x0;
  const bh = b => b.y1 - b.y0;
  const area = b => Math.max(0, bw(b)) * Math.max(0, bh(b));
  const union = (a, b) => box(Math.min(a.x0, b.x0), Math.min(a.y0, b.y0), Math.max(a.x1, b.x1), Math.max(a.y1, b.y1));
  const inter = (a, b) => box(Math.max(a.x0, b.x0), Math.max(a.y0, b.y0), Math.min(a.x1, b.x1), Math.min(a.y1, b.y1));
  const grow = (b, d) => box(b.x0 - d, b.y0 - d, b.x1 + d, b.y1 + d);
  const clip = (b, c) => box(Math.max(b.x0, c.x0), Math.max(b.y0, c.y0), Math.min(b.x1, c.x1), Math.min(b.y1, c.y1));
  const center = b => [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
  const contains = (b, x, y) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1;
  function gap(a, b) {
    const gx = Math.max(0, Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1));
    const gy = Math.max(0, Math.max(a.y0, b.y0) - Math.min(a.y1, b.y1));
    return Math.hypot(gx, gy);
  }
  function overlap1(a0, a1, b0, b1) { return Math.max(0, Math.min(a1, b1) - Math.max(a0, b0)); }

  // ---------- rendering ----------
  async function renderForAnalysis(page) {
    const vp1 = page.getViewport({ scale: 1 });
    let scale = PX_PER_MM * 25.4 / 72;
    const longSide = Math.max(vp1.width, vp1.height) * scale;
    if (longSide > MAX_SIDE) scale *= MAX_SIDE / longSide;
    const vp = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(vp.width);
    canvas.height = Math.ceil(vp.height);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // Annotations are left out: they are not part of the label artwork.
    await page.render({ canvasContext: ctx, viewport: vp, annotationMode: 0 }).promise;
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    canvas.width = canvas.height = 0; // free memory early (mobile)
    return { img, vp, pxPerMm: scale * 72 / 25.4 };
  }

  async function textItems(page, vp) {
    let tc;
    try { tc = await page.getTextContent(); } catch (e) { return []; }
    const Util = global.pdfjsLib.Util;
    const out = [];
    for (const it of tc.items) {
      if (!it.str || !it.str.trim()) continue;
      const t = Util.transform(vp.transform, it.transform);
      const fh = Math.hypot(t[2], t[3]);
      const len = it.width * vp.scale;
      // direction of the baseline in viewport space
      const ang = Math.atan2(t[1], t[0]);
      const ux = Math.cos(ang), uy = Math.sin(ang);
      const px = -uy, py = ux; // "up" is -perp in canvas coords
      const pts = [[t[4], t[5]], [t[4] + ux * len, t[5] + uy * len],
        [t[4] - px * fh, t[5] - py * fh], [t[4] + ux * len - px * fh, t[5] + uy * len - py * fh]];
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      out.push({ str: it.str, n: norm(it.str), b: box(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)) });
    }
    return out;
  }

  // ---------- pixel analysis ----------
  function inkMask(img) {
    const { width: W, height: H, data } = img;
    const ink = new Uint8Array(W * H);
    for (let i = 0, p = 0; i < ink.length; i++, p += 4) {
      // composite over white for transparent pixels
      const a = data[p + 3] / 255;
      const lum = (0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]) * a + 255 * (1 - a);
      ink[i] = lum < INK_LUM ? 1 : 0;
    }
    return ink;
  }

  // run length (clamped to 255) of ink through each pixel, horizontally and vertically
  function runLengths(ink, W, H) {
    const hr = new Uint8Array(W * H), vr = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) {
      const o = y * W;
      let x = 0;
      while (x < W) {
        if (!ink[o + x]) { x++; continue; }
        let e = x; while (e < W && ink[o + e]) e++;
        const L = Math.min(255, e - x);
        hr.fill(L, o + x, o + e);
        x = e;
      }
    }
    for (let x = 0; x < W; x++) {
      let y = 0;
      while (y < H) {
        if (!ink[y * W + x]) { y++; continue; }
        let e = y; while (e < H && ink[e * W + x]) e++;
        const L = Math.min(255, e - y);
        for (let k = y; k < e; k++) vr[k * W + x] = L;
        y = e;
      }
    }
    return { hr, vr };
  }

  /** Long thin (possibly dashed) horizontal / vertical lines. */
  function findLines(ink, hr, vr, W, H, mm) {
    const maxThick = Math.max(2, Math.round(1.2 * mm));
    const minDash = Math.max(3, Math.round(1.0 * mm));
    const maxGap = Math.round(4 * mm);
    const minLen = Math.round(25 * mm);
    const lines = [];

    function scan(horizontal) {
      const n = horizontal ? H : W, m = horizontal ? W : H;
      const segs = [];
      for (let a = 0; a < n; a++) {
        let s = -1, last = -1, cov = 0;
        const flush = () => {
          if (s >= 0) {
            const len = last - s + 1;
            if (len >= minLen && cov / len >= 0.45) segs.push({ a, s, e: last + 1, cov: cov / len });
          }
          s = -1; cov = 0;
        };
        for (let b = 0; b < m; b++) {
          const i = horizontal ? a * W + b : b * W + a;
          const ok = ink[i] && (horizontal ? (vr[i] <= maxThick && hr[i] >= minDash)
                                           : (hr[i] <= maxThick && vr[i] >= minDash));
          if (!ok) continue;
          if (s >= 0 && b - last > maxGap) flush();
          if (s < 0) s = b;
          last = b; cov++;
        }
        flush();
      }
      // merge adjacent rows/cols into line objects
      const out = [];
      for (const sg of segs) {
        let hit = null;
        for (const l of out) {
          if (sg.a - l.a1 <= 1 && overlap1(sg.s, sg.e, l.s, l.e) >= 0.5 * Math.min(sg.e - sg.s, l.e - l.s)) { hit = l; break; }
        }
        if (hit) {
          hit.a1 = sg.a; hit.s = Math.min(hit.s, sg.s); hit.e = Math.max(hit.e, sg.e);
          hit.cov = Math.max(hit.cov, sg.cov);
        } else out.push({ a0: sg.a, a1: sg.a, s: sg.s, e: sg.e, cov: sg.cov });
      }
      for (const l of out) {
        if (l.a1 - l.a0 + 1 > maxThick + 1) continue; // that's a filled area edge, not a line
        const b = horizontal ? box(l.s, l.a0, l.e, l.a1 + 1) : box(l.a0, l.s, l.a1 + 1, l.e);
        lines.push({ dir: horizontal ? 'h' : 'v', b, pos: (l.a0 + l.a1 + 1) / 2, s: l.s, e: l.e, dashed: l.cov < 0.88 });
      }
    }
    scan(true); scan(false);
    return lines;
  }

  /** Per-cell texture statistics, used for code detection and block segmentation. */
  function cellStats(ink, W, H, C, lines) {
    const CW = Math.ceil(W / C), CH = Math.ceil(H / C);
    const n = CW * CH;
    const cnt = new Uint16Array(n), he = new Uint16Array(n), ve = new Uint16Array(n);
    for (let y = 0; y < H; y++) {
      const o = y * W, cy = (y / C | 0) * CW;
      for (let x = 0; x < W; x++) {
        const v = ink[o + x];
        const c = cy + (x / C | 0);
        if (v) cnt[c]++;
        if (x + 1 < W && v !== ink[o + x + 1]) he[c]++;
        if (y + 1 < H && v !== ink[o + W + x]) ve[c]++;
      }
    }
    // ink not belonging to ruling lines, for block segmentation
    const blk = Uint16Array.from(cnt);
    for (const l of lines) {
      for (let y = l.b.y0; y < l.b.y1; y++) for (let x = l.b.x0; x < l.b.x1; x++) {
        if (ink[y * W + x]) { const c = (y / C | 0) * CW + (x / C | 0); if (blk[c]) blk[c]--; }
      }
    }
    return { CW, CH, C, cnt, he, ve, blk };
  }

  // connected components on a cell grid. `isOn(i)` membership, `link` = cell gap bridged
  function components(CW, CH, isOn, link) {
    // link 0 = 4-connectivity, link n = 8-connectivity bridging gaps of n-1 cells
    const nbrs = [];
    if (link === 0) nbrs.push([1, 0], [-1, 0], [0, 1], [0, -1]);
    else for (let dy = -link; dy <= link; dy++) for (let dx = -link; dx <= link; dx++) if (dx || dy) nbrs.push([dx, dy]);
    const lab = new Int32Array(CW * CH).fill(-1);
    const comps = [];
    const q = [];
    for (let i = 0; i < CW * CH; i++) {
      if (lab[i] >= 0 || !isOn(i)) continue;
      const id = comps.length;
      const comp = { cx0: 1e9, cy0: 1e9, cx1: -1, cy1: -1, n: 0, cells: [] };
      lab[i] = id; q.length = 0; q.push(i);
      while (q.length) {
        const k = q.pop();
        const x = k % CW, y = (k / CW) | 0;
        comp.n++; comp.cells.push(k);
        if (x < comp.cx0) comp.cx0 = x; if (x > comp.cx1) comp.cx1 = x;
        if (y < comp.cy0) comp.cy0 = y; if (y > comp.cy1) comp.cy1 = y;
        for (const [dx, dy] of nbrs) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= CW || ny >= CH) continue;
          const j = ny * CW + nx;
          if (lab[j] < 0 && isOn(j)) { lab[j] = id; q.push(j); }
        }
      }
      comps.push(comp);
    }
    return comps;
  }

  /**
   * Codes are found as solid, "busy" patches of cells, classified on their
   * aggregate texture: 1D barcodes are strongly anisotropic (edges only across
   * the bars), 2D codes are isotropic, square and much denser than text.
   */
  function findCodes(st, mm, textCover) {
    const { CW, CH, C, cnt, he, ve } = st;
    const A = C * C, E = C * (C - 1);
    const n = CW * CH;
    const busy = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const d = cnt[i] / A;
      if (d >= 0.12 && d <= 0.95 && (he[i] + ve[i]) / E >= 0.08) busy[i] = 1;
    }
    // close one-cell holes (solid parts of wide bars / QR finder patterns)
    const filled = Uint8Array.from(busy);
    for (let y = 1; y < CH - 1; y++) for (let x = 1; x < CW - 1; x++) {
      const i = y * CW + x;
      if (busy[i] || cnt[i] / A < 0.5) continue;
      if ((busy[i - 1] && busy[i + 1]) || (busy[i - CW] && busy[i + CW])) filled[i] = 1;
    }
    const codes = [];
    for (const c of components(CW, CH, i => filled[i], 0)) {
      const b = box(c.cx0 * C, c.cy0 * C, (c.cx1 + 1) * C, (c.cy1 + 1) * C);
      const cells = (c.cx1 - c.cx0 + 1) * (c.cy1 - c.cy0 + 1);
      const fill = c.n / cells;
      let sh = 0, sv = 0, sc = 0, tc = 0;
      for (const k of c.cells) { sh += he[k]; sv += ve[k]; sc += cnt[k]; tc += textCover[k]; }
      const dens = sc / (c.n * A);
      const aniso = (sh + 1) / (sv + 1);
      const long = Math.max(bw(b), bh(b)), short = Math.min(bw(b), bh(b));
      const textual = tc / c.n;
      if ((aniso >= 3 && bw(b) >= bh(b) * 0.3 || aniso <= 1 / 3 && bh(b) >= bw(b) * 0.3) &&
          long >= 12 * mm && short >= 4 * mm && fill >= 0.6 && dens >= 0.2 && dens <= 0.85) {
        codes.push({ type: '1d', b });
      } else if (aniso > 0.5 && aniso < 2 && bw(b) >= 7 * mm && bh(b) >= 7 * mm &&
                 bw(b) / bh(b) > 0.6 && bw(b) / bh(b) < 1.67 &&
                 // the outer cells are partly empty when the code is off the analysis grid:
                 // accept a lower fill if the shape is close to a square
                 (fill >= 0.75 || fill >= 0.65 && short / long >= 0.85) &&
                 dens >= 0.38 && dens <= 0.75 && textual < 0.3) {
        codes.push({ type: '2d', b });
      }
    }
    return codes;
  }

  function textCoverGrid(st, texts) {
    const { CW, CH, C } = st;
    const cov = new Float32Array(CW * CH);
    for (const t of texts) {
      const x0 = Math.max(0, t.b.x0 / C | 0), x1 = Math.min(CW - 1, t.b.x1 / C | 0);
      const y0 = Math.max(0, t.b.y0 / C | 0), y1 = Math.min(CH - 1, t.b.y1 / C | 0);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const cb = box(x * C, y * C, (x + 1) * C, (y + 1) * C);
        cov[y * CW + x] = Math.min(1, cov[y * CW + x] + area(inter(cb, t.b)) / (C * C));
      }
    }
    return cov;
  }

  function findBlocks(st, mm) {
    const { CW, CH, C, blk } = st;
    const minInk = Math.max(2, (C * C * 0.004) | 0);
    return components(CW, CH, i => blk[i] >= minInk, 1)
      .map(c => ({ b: box(c.cx0 * C, c.cy0 * C, (c.cx1 + 1) * C, (c.cy1 + 1) * C), n: c.n }))
      .filter(k => k.n >= 2 || (bw(k.b) > 2 * mm));
  }

  function wordHits(text, list) {
    let n = 0;
    for (const w of list) if (text.includes(w)) n++;
    return n;
  }

  function classifyBlocks(blocks, texts, codes) {
    for (const k of blocks) {
      const s = ' ' + texts.filter(t => { const [x, y] = center(t.b); return contains(k.b, x, y); }).map(t => t.n).join(' ') + ' ';
      k.instr = wordHits(s, INSTRUCTION_WORDS) + (/(^|\s)[1-9][.)]\s/.test(s) ? 1 : 0);
      k.lbl = wordHits(s, LABEL_WORDS);
      k.hasCode = codes.some(c => area(inter(c.b, k.b)) > 0.3 * area(c.b));
      k.instructions = !k.hasCode && k.instr >= 2 && k.instr > k.lbl;
    }
  }

  function propagateInstructions(blocks, mm) {
    let changed = true;
    while (changed) {
      changed = false;
      for (const k of blocks) {
        if (k.instructions || k.hasCode || k.lbl > 0) continue;
        if (blocks.some(o => o.instructions && gap(o.b, k.b) <= 8 * mm)) { k.instructions = true; changed = true; }
      }
    }
  }

  // ---------- region reasoning ----------
  function barriers(S, lines, page) {
    const r = { top: { pos: page.y0, line: null }, bottom: { pos: page.y1, line: null },
                left: { pos: page.x0, line: null }, right: { pos: page.x1, line: null } };
    for (const l of lines) {
      if (l.dir === 'h') {
        if (overlap1(l.s, l.e, S.x0, S.x1) < 0.6 * bw(S)) continue;
        if (l.b.y1 <= S.y0 && l.b.y0 >= r.top.pos) r.top = { pos: l.b.y0, line: l };
        if (l.b.y0 >= S.y1 && l.b.y1 <= r.bottom.pos) r.bottom = { pos: l.b.y1, line: l };
      } else {
        if (overlap1(l.s, l.e, S.y0, S.y1) < 0.6 * bh(S)) continue;
        if (l.b.x1 <= S.x0 && l.b.x0 >= r.left.pos) r.left = { pos: l.b.x0, line: l };
        if (l.b.x0 >= S.x1 && l.b.x1 <= r.right.pos) r.right = { pos: l.b.x1, line: l };
      }
    }
    return r;
  }

  // ink density (excluding ruling lines) in a ring just outside box b
  function ringDensity(st, b, d, page) {
    const { CW, CH, C, blk } = st;
    const outer = clip(grow(b, d), page);
    let ink = 0, tot = 0;
    const x0 = Math.max(0, outer.x0 / C | 0), x1 = Math.min(CW - 1, (outer.x1 - 1) / C | 0);
    const y0 = Math.max(0, outer.y0 / C | 0), y1 = Math.min(CH - 1, (outer.y1 - 1) / C | 0);
    const inner = grow(b, C);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const cx = (x + 0.5) * C, cy = (y + 0.5) * C;
      if (contains(inner, cx, cy)) continue;
      ink += blk[y * CW + x]; tot += C * C;
    }
    return tot ? ink / tot : 0;
  }

  /**
   * A solid line that is about as long as the label region is part of the
   * label's own layout (e.g. the rule between sender and recipient), not a
   * boundary: the region is allowed to grow across it. Dashed lines are cut
   * guides and always stop the growth.
   */
  function regionFor(S0, ctx) {
    let lines = ctx.lines, res;
    for (let k = 0; k < 4; k++) {
      res = regionOnce(S0, { ...ctx, lines });
      if (res.kind === 'frame' || !res.internal.length) return res;
      lines = lines.filter(l => !res.internal.includes(l));
    }
    return res;
  }

  /**
   * Smallest closed box made of four ruling lines (solid or dashed, rounded
   * corners tolerated) that encloses the seed and has quiet surroundings.
   */
  function findFrame(S, ctx) {
    const { lines, page, mm, st } = ctx;
    const tol = 6 * mm;
    const hs = lines.filter(l => l.dir === 'h'), vs = lines.filter(l => l.dir === 'v');
    const frames = [];
    for (const top of hs) {
      if (top.b.y1 > S.y0 + 1) continue;
      for (const bot of hs) {
        if (bot.b.y0 < S.y1 - 1) continue;
        if (Math.abs(top.s - bot.s) > tol || Math.abs(top.e - bot.e) > tol) continue;
        const x0 = Math.min(top.s, bot.s), x1 = Math.max(top.e, bot.e);
        if (x0 > S.x0 + 1 || x1 < S.x1 - 1) continue;
        const sideOk = (l, x) => Math.abs(l.pos - x) <= tol && Math.abs(l.s - top.pos) <= tol && Math.abs(l.e - bot.pos) <= tol;
        const left = vs.find(l => sideOk(l, x0)), right = vs.find(l => sideOk(l, x1));
        if (!left || !right) continue;
        const b = box(left.b.x0, top.b.y0, right.b.x1, bot.b.y1);
        if (area(b) >= 0.8 * area(page)) continue;
        frames.push(b);
      }
    }
    frames.sort((a, b) => area(a) - area(b));
    return frames.find(b => ringDensity(st, b, 6 * mm, page) < 0.03) || null;
  }

  function regionOnce(S0, ctx) {
    const { lines, blocks, page, mm } = ctx;
    const frame = findFrame(S0, ctx);
    if (frame) return { b: frame, kind: 'frame', internal: [] };
    const cur = S0;
    const r = barriers(cur, lines, page);
    const C = box(r.left.pos, r.top.pos, r.right.pos, r.bottom.pos);
    // grow from the seed through nearby non-instruction blocks inside C,
    // always taking the nearest block first
    let R = clip(cur, C);
    const G = 22 * mm;
    const cand = blocks.filter(k => {
      if (k.instructions) return false;
      const [cx, cy] = center(k.b);
      return contains(C, cx, cy);
    });
    const used = new Set();
    for (;;) {
      let best = -1, bd = Infinity;
      cand.forEach((k, i) => {
        if (used.has(i)) return;
        const d = gap(k.b, R);
        if (d < bd) { bd = d; best = i; }
      });
      if (best < 0 || bd > G) break;
      used.add(best);
      // never extend across an instruction block
      const next = clip(union(R, cand[best].b), C);
      if (blocks.some(k => k.instructions && area(inter(k.b, next)) > 0.3 * area(k.b))) continue;
      R = next;
    }
    // lines that belong to the label itself: include them, and when they are
    // solid and stopped the growth, report them so the caller can look past them
    const internal = [];
    const side = (bar, horizontal) => {
      const l = bar.line; if (!l) return;
      const span = horizontal ? [R.x0, R.x1] : [R.y0, R.y1];
      const len = l.e - l.s;
      const near = horizontal ? Math.min(Math.abs(l.pos - R.y0), Math.abs(l.pos - R.y1))
                              : Math.min(Math.abs(l.pos - R.x0), Math.abs(l.pos - R.x1));
      if (near > G) return;
      if (len <= 1.25 * (span[1] - span[0]) && overlap1(l.s, l.e, span[0], span[1]) >= 0.7 * len) {
        R = union(R, l.b);
        if (!l.dashed) internal.push(l);
      }
    };
    side(r.top, true); side(r.bottom, true); side(r.left, false); side(r.right, false);
    // a solid rule with label content right behind it is internal; with only
    // white space or instructions behind it, it is the label's outer edge
    const behind = l => {
      const d = 12 * mm;
      const probe = l.dir === 'h'
        ? (l.pos < (R.y0 + R.y1) / 2 ? box(l.s, l.b.y0 - d, l.e, l.b.y0 - 1) : box(l.s, l.b.y1 + 1, l.e, l.b.y1 + d))
        : (l.pos < (R.x0 + R.x1) / 2 ? box(l.b.x0 - d, l.s, l.b.x0 - 1, l.e) : box(l.b.x1 + 1, l.s, l.b.x1 + d, l.e));
      return blocks.some(k => !k.instructions && area(inter(k.b, probe)) > 0);
    };
    return { b: R, kind: 'grown', internal: internal.filter(behind) };
  }

  function clusterCodes(codes, mm) {
    const parent = codes.map((_, i) => i);
    const find = i => parent[i] === i ? i : (parent[i] = find(parent[i]));
    for (let i = 0; i < codes.length; i++) for (let j = i + 1; j < codes.length; j++) {
      if (gap(codes[i].b, codes[j].b) <= 50 * mm) parent[find(i)] = find(j);
    }
    const map = new Map();
    codes.forEach((c, i) => {
      const r = find(i);
      if (!map.has(r)) map.set(r, { b: c.b, codes: [], score: 0 });
      const g = map.get(r);
      g.b = union(g.b, c.b); g.codes.push(c);
      g.score += area(c.b) * (c.type === '1d' ? 2 : 1);
    });
    return [...map.values()].sort((a, b) => b.score - a.score);
  }

  const STRONG_LABEL = ['destinatario', 'mittente', 'recipient', 'sender', 'ship to', 'odbiorca', 'nadawca',
    'destinataire', 'expediteur', 'empfanger', 'absender', 'remitente'];
  function textSeeds(texts) {
    const strong = [], track = [];
    for (const t of texts) {
      const compact = t.str.replace(/\s/g, '');
      const digits = (compact.match(/\d/g) || []).length;
      if (STRONG_LABEL.some(w => t.n.includes(w))) strong.push(t.b);
      else if (/[0-9A-Z]{10,}/.test(compact) && digits >= 8) track.push(t.b);
    }
    // need an address heading plus either a second one or a tracking number
    if (strong.length && (strong.length + track.length) >= 2) return strong.concat(track);
    return [];
  }

  /**
   * Analyse one PDF.js page.
   * @returns {Promise<{keeps:Array, codes:Array, lines:Array, blocks:Array, method:string, hasText:boolean}>}
   */
  async function analyzePage(page) {
    const { img, vp, pxPerMm: mm } = await renderForAnalysis(page);
    const W = img.width, H = img.height;
    const texts = await textItems(page, vp);
    const ink = inkMask(img);
    const { hr, vr } = runLengths(ink, W, H);
    const lines = findLines(ink, hr, vr, W, H, mm);
    const C = Math.max(6, Math.round(2 * mm));
    const st = cellStats(ink, W, H, C, lines);
    const codes = findCodes(st, mm, textCoverGrid(st, texts));
    const blocks = findBlocks(st, mm);
    classifyBlocks(blocks, texts, codes);
    propagateInstructions(blocks, mm);
    const page_ = box(0, 0, W, H);
    const ctx = { lines, blocks, page: page_, mm, st };

    let seeds = [], method = 'codes';
    if (codes.length) {
      const clusters = clusterCodes(codes, mm);
      const best = clusters[0].score;
      seeds = clusters.filter(c => c.score >= 0.15 * best).map(c => c.b);
    } else {
      const ts = textSeeds(texts);
      if (ts.length) { seeds = [ts.reduce(union)]; method = 'text'; }
      else method = 'none';
    }

    const margin = 1.5 * mm;
    // A page already the size of a label (10x15 cm, 4x6", 4x8") is the label: keep it whole.
    const labelPage = Math.min(W, H) <= 120 * mm && Math.max(W, H) <= 210 * mm;
    let regions = labelPage && seeds.length
      ? [{ b: page_, kind: 'page' }]
      : seeds.map(S => regionFor(S, ctx)).map(r => ({ ...r, b: clip(grow(r.b, margin), page_) }));
    // merge overlapping regions
    for (let i = 0; i < regions.length; i++) for (let j = i + 1; j < regions.length; j++) {
      if (area(inter(regions[i].b, regions[j].b)) > 0) {
        regions[i].b = union(regions[i].b, regions[j].b); regions.splice(j, 1); j = i;
      }
    }

    const nb = b => ({ x: b.x0 / W, y: b.y0 / H, w: bw(b) / W, h: bh(b) / H });
    return {
      keeps: regions.map(r => ({ ...nb(r.b), kind: r.kind })),
      codes: codes.map(c => ({ type: c.type, ...nb(c.b) })),
      lines: lines.map(l => ({ dashed: l.dashed, ...nb(l.b) })),
      blocks: blocks.map(k => ({ instructions: k.instructions, ...nb(k.b) })),
      method,
      hasText: texts.length > 0,
      texts: texts.map(t => nb(t.b)),
      sizeMm: { w: W / mm, h: H / mm }
    };
  }

  global.LabelDetect = { analyzePage };
})(window);
