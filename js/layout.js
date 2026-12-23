/*
 * Sheet layouts: puts the printed areas ("pieces") of one or more PDFs on
 * new sheets, several per A4/Letter page or one per 10x15 cm / 4x6" label.
 * Every piece is embedded as a clipped vector form (no rasterisation).
 */
(function (global) {
  'use strict';

  const MM = 72 / 25.4;
  // Sizes in points. `thermal` formats hold one piece per page.
  const PAPERS = {
    a4: { w: 210 * MM, h: 297 * MM, margin: 5 * MM },
    letter: { w: 612, h: 792, margin: 0.2 * 72 },
    '10x15': { w: 100 * MM, h: 150 * MM, margin: 2 * MM, thermal: true },
    '4x6': { w: 288, h: 432, margin: 2 * MM, thermal: true }
  };
  const GAP = 4 * MM;           // room for scissors between two labels
  const COMPACT_MIN = 0.9;      // never shrink below this just to save paper
  const EPS = 0.01;

  /** Joins overlapping areas, so shared content is not printed twice. */
  function mergeOverlaps(rects) {
    const out = rects.map(r => ({ x: r.x, y: r.y, w: r.w, h: r.h }));
    for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
      const a = out[i], b = out[j];
      if (Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 1e-6 &&
          Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1e-6) {
        const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
        out[i] = { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
        out.splice(j, 1);
        i = -1; break;          // the grown area may now touch earlier ones
      }
    }
    return out;
  }

  /** Guillotine packing of all pieces at `scale` (less for pieces that would not fit a sheet). */
  function packAt(sizes, paper, scale) {
    // No single orientation rule wins for every mix: try them all, keep the fewest sheets.
    return [null, false, true].map(turn => packTurned(sizes, paper, scale, turn))
      .reduce((a, b) => b.sheets < a.sheets ? b : a);
  }

  /** @param {?boolean} turn  preferred orientation; null = whichever wastes less room */
  function packTurned(sizes, paper, scale, turn) {
    const sheets = [];
    const placed = new Array(sizes.length);
    const order = sizes.map((_, i) => i);
    // largest first packs tighter; one-per-page prints keep the order the user loaded them in
    if (!paper.thermal) order.sort((a, b) => sizes[b].w * sizes[b].h - sizes[a].w * sizes[a].h || a - b);
    for (const i of order) {
      const { w, h, full } = sizes[i];
      // a whole label-sized page brings its own white border
      const m = paper.thermal && full ? 0 : paper.margin;
      const W = paper.w - 2 * m, H = paper.h - 2 * m;
      const fit = Math.max(Math.min(W / w, H / h), Math.min(W / h, H / w));
      const s = Math.min(scale, fit);
      const find = si => {
        let best = null;
        sheets[si].forEach((f, fi) => {
          for (const rot of [false, true]) {
            const pw = (rot ? h : w) * s, ph = (rot ? w : h) * s;
            if (pw > f.w + EPS || ph > f.h + EPS) continue;
            const score = Math.min(f.w - pw, f.h - ph) + (turn !== null && rot !== turn ? 1e6 : 0);
            if (!best || score < best.score - EPS) best = { si, fi, rot, pw, ph, score };
          }
        });
        return best;
      };
      let b = null;
      if (!paper.thermal) for (let si = 0; si < sheets.length && !b; si++) b = find(si);
      if (!b) { sheets.push([{ x: m, y: m, w: W, h: H }]); b = find(sheets.length - 1); }
      const free = sheets[b.si];
      const f = free.splice(b.fi, 1)[0];
      placed[i] = { sheet: b.si, x: f.x, y: f.y, w: b.pw, h: b.ph, rot: b.rot, scale: s };
      // split what is left so that the larger remainder stays in one piece
      const rw = f.w - b.pw - GAP, rh = f.h - b.ph - GAP;
      const wide = rw * f.h < rh * f.w;
      if (rw > 0) free.push({ x: f.x + b.pw + GAP, y: f.y, w: rw, h: wide ? b.ph : f.h });
      if (rh > 0) free.push({ x: f.x, y: f.y + b.ph + GAP, w: wide ? f.w : b.pw, h: rh });
    }
    return { sheets: sheets.length, placed };
  }

  /**
   * @param {Array<{w,h,full}>} sizes  piece sizes in points; full = a whole page, not a crop
   * @param {string} paperId      key of PAPERS
   * @param {boolean} compact     allow down to 90% when it saves sheets
   * @returns {{sheets:number, placed:Array, minScale:number}} positions from the top-left corner
   */
  function pack(sizes, paperId, compact) {
    const paper = PAPERS[paperId];
    let best = packAt(sizes, paper, 1);
    if (compact && !paper.thermal) {
      for (let pct = 99; pct >= COMPACT_MIN * 100 && best.sheets > 1; pct--) {
        const r = packAt(sizes, paper, pct / 100);
        if (r.sheets < best.sheets) best = r;
      }
    }
    best.minScale = best.placed.reduce((m, p) => Math.min(m, p.scale), 1);
    return best;
  }

  const mul = (m, n) => [   // apply n first, then m
    m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]
  ];

  async function load(bytes) {
    const doc = await global.PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
    // Encrypted content cannot be moved to another document: it would come out garbled.
    if (doc.isEncrypted) { const e = new Error('encrypted PDF'); e.code = 'encrypted'; throw e; }
    return doc;
  }

  /**
   * @param {Array<{bytes:Uint8Array, pages:Array<{keeps:Array, vp1:Object}>}>} docs
   *        already whitened PDFs; pages[i] describes page i
   * @returns {Promise<{bytes:Uint8Array, labels:number, sheets:number, minScale:number}>}
   */
  async function compose(docs, paperId, compact) {
    const L = global.PDFLib, paper = PAPERS[paperId];
    const out = await L.PDFDocument.create();
    const pieces = [];
    for (const d of docs) {
      const src = await load(d.bytes);
      const mine = [];
      d.pages.forEach((p, i) => {
        const areas = p.keeps.length ? mergeOverlaps(p.keeps) : [{ x: 0, y: 0, w: 1, h: 1 }];
        for (const a of areas) {
          const vp = p.vp1;
          const u0 = a.x * vp.width, v0 = a.y * vp.height, w = a.w * vp.width, h = a.h * vp.height;
          const [ax, ay] = vp.convertToPdfPoint(u0, v0), [bx, by] = vp.convertToPdfPoint(u0 + w, v0 + h);
          mine.push({
            page: src.getPage(i), vp, u0, v0, w, h, full: a.w > 0.999 && a.h > 0.999,
            bbox: { left: Math.min(ax, bx), right: Math.max(ax, bx), bottom: Math.min(ay, by), top: Math.max(ay, by) }
          });
        }
      });
      const forms = await out.embedPages(mine.map(m => m.page), mine.map(m => m.bbox), mine.map(() => [1, 0, 0, 1, 0, 0]));
      mine.forEach((m, i) => { m.form = forms[i]; });
      pieces.push(...mine);
    }
    const res = pack(pieces, paperId, compact);
    const sheets = Array.from({ length: res.sheets }, () => out.addPage([paper.w, paper.h]));
    pieces.forEach((pc, i) => {
      const p = res.placed[i], s = p.scale;
      // on a one-label page, centre the label
      const x = paper.thermal ? (paper.w - p.w) / 2 : p.x, y = paper.thermal ? (paper.h - p.h) / 2 : p.y;
      // displayed page (y down) -> sheet (y up), optionally turned 90 degrees clockwise
      const place = p.rot
        ? [0, -s, -s, 0, x + s * (pc.v0 + pc.h), paper.h - y + s * pc.u0]
        : [s, 0, 0, -s, x - s * pc.u0, paper.h - y + s * pc.v0];
      const sheet = sheets[p.sheet];
      const name = sheet.node.newXObject('Label', pc.form.ref);
      sheet.pushOperators(L.pushGraphicsState(),
        L.concatTransformationMatrix(...mul(place, pc.vp.transform)),
        L.drawObject(name), L.popGraphicsState());
    });
    return { bytes: await out.save(), labels: pieces.length, sheets: res.sheets, minScale: res.minScale };
  }

  /** Joins already processed PDFs, pages unchanged. */
  async function merge(list) {
    if (list.length === 1) return list[0];
    const out = await global.PDFLib.PDFDocument.create();
    for (const bytes of list) {
      const src = await load(bytes);
      (await out.copyPages(src, src.getPageIndices())).forEach(p => out.addPage(p));
    }
    return out.save();
  }

  global.LabelLayout = { PAPERS, pack, compose, merge, mergeOverlaps };
})(typeof window !== 'undefined' ? window : globalThis);
