(function () {
  'use strict';

  const T = {
    it: {
      upload: 'Carica PDF', detect: 'Rileva etichetta', addKeep: '+ Area da tenere', addWhite: '+ Zona bianca',
      preset: 'Preset InPost/Vinted', preview: 'Anteprima di stampa', download: 'Scarica PDF', print: 'Stampa',
      drop: "Trascina qui il PDF dell'etichetta", drop2: 'oppure tocca per selezionarlo',
      includePage: 'Includi questa pagina', page: 'Pagina {n} di {t}',
      keep: 'Da stampare', white: 'Zona bianca', del: 'Elimina',
      loading: 'Caricamento…', analyzing: 'Analisi della pagina {n}…', building: 'Preparazione del PDF…',
      found: 'Etichetta rilevata: {codes}. Tutto il resto verrà sbiancato. Puoi spostare e ridimensionare il riquadro verde.',
      foundText: 'Nessun codice trovato: area stimata dal testo (destinatario, tracking). Verifica e correggi il riquadro verde.',
      notFound: 'Nessuna etichetta riconosciuta in questa pagina: aggiungi un’“Area da tenere” o usa il preset.',
      skipped: 'Pagina senza etichetta: esclusa dalla stampa (puoi includerla di nuovo).',
      c1d: '{n} codice a barre', c1dp: '{n} codici a barre', c2d: '{n} QR/DataMatrix',
      frame: 'riquadro dell’etichetta riconosciuto',
      hint: 'Il PDF prodotto è quello originale con le zone bianche aggiunte: testo e codici restano vettoriali, nessuna perdita di qualità. In stampa scegli “Dimensioni effettive / 100%”.',
      printFallback: 'Il browser non consente la stampa diretta del PDF. ', openPdf: 'Apri il PDF',
      share: 'Condividi', save: 'Salva PDF', saved: 'PDF salvato.',
      smart: 'Smart', ink: 'Inchiostro',
      smartTip: 'Smart sceglie una percentuale ecologica e lascia codici a barre e QR al 100% di nero, così restano leggibili dagli scanner.',
      ecoSaving: 'Risparmio stimato su questa pagina: <b>~{n}%</b> di inchiostro.',
      ecoSmart: 'Smart: codici protetti al 100%, consigliato {n}%.',
      ecoNoCodes: 'Nessun codice rilevato: anche i codici vengono schiariti, sotto il 70% potrebbero non essere letti.',
      ecoCodesRisk: 'Attenzione: senza Smart anche codici a barre e QR vengono schiariti; sotto il 70% gli scanner potrebbero non leggerli.',
      noPages: 'Nessuna pagina inclusa.', error: 'Errore: {e}',
      printNote: 'Usa il pulsante “Stampa” dell’app: stampa il PDF originale in qualità piena.'
    },
    en: {
      upload: 'Load PDF', detect: 'Detect label', addKeep: '+ Keep area', addWhite: '+ White zone',
      preset: 'InPost/Vinted preset', preview: 'Print preview', download: 'Download PDF', print: 'Print',
      drop: 'Drop your shipping label PDF here', drop2: 'or tap to select it',
      includePage: 'Include this page', page: 'Page {n} of {t}',
      keep: 'Printed', white: 'White zone', del: 'Delete',
      loading: 'Loading…', analyzing: 'Analysing page {n}…', building: 'Building PDF…',
      found: 'Label detected: {codes}. Everything else will be whitened. You can move and resize the green panel.',
      foundText: 'No codes found: area estimated from text (recipient, tracking). Check and adjust the green panel.',
      notFound: 'No label recognised on this page: add a “Keep area” or use the preset.',
      skipped: 'Page without a label: excluded from printing (you can include it again).',
      c1d: '{n} barcode', c1dp: '{n} barcodes', c2d: '{n} QR/DataMatrix',
      frame: 'label frame recognised',
      hint: 'The output is the original PDF with white zones added: text and codes stay vector, no quality loss. When printing choose “Actual size / 100%”.',
      printFallback: 'The browser does not allow printing the PDF directly. ', openPdf: 'Open the PDF',
      share: 'Share', save: 'Save PDF', saved: 'PDF saved.',
      smart: 'Smart', ink: 'Ink',
      smartTip: 'Smart picks an eco-friendly level and keeps barcodes and QR codes at 100% black so scanners can still read them.',
      ecoSaving: 'Estimated saving on this page: <b>~{n}%</b> ink.',
      ecoSmart: 'Smart: codes protected at 100%, recommended {n}%.',
      ecoNoCodes: 'No codes detected: codes get lightened too, below 70% they may not scan.',
      ecoCodesRisk: 'Warning: without Smart, barcodes and QR codes are lightened too; below 70% scanners may fail to read them.',
      noPages: 'No pages included.', error: 'Error: {e}',
      printNote: 'Use the app’s “Print” button: it prints the original PDF at full quality.'
    }
  };

  const $ = id => document.getElementById(id);
  const DEBUG = /[?&]debug=1/.test(location.search);
  // Present when running inside the Android app (see android/…/MainActivity.java)
  const NATIVE = window.TonerSaverNative || null;
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  const state = {
    lang: (navigator.language || 'it').toLowerCase().startsWith('it') ? 'it' : 'en',
    file: null, bytes: null, pdf: null,
    pages: [],   // {vp1, keeps:[], whites:[], include, detect, status}
    cur: 0, sel: null, preview: false, busy: false,
    ink: { level: 1, smart: false }   // level 0..1: 1 = unchanged, 0 = blank page
  };
  try {
    const saved = JSON.parse(localStorage.getItem('tonerSaver.ink') || 'null');
    if (saved && typeof saved.level === 'number') state.ink = { level: Math.min(1, Math.max(0, saved.level)), smart: !!saved.smart };
  } catch (e) { /* storage unavailable */ }
  function saveInk() { try { localStorage.setItem('tonerSaver.ink', JSON.stringify(state.ink)); } catch (e) { /* ignore */ } }

  function t(key, vars) {
    let s = (T[state.lang] && T[state.lang][key]) || T.en[key] || key;
    if (vars) for (const k in vars) s = s.replace('{' + k + '}', vars[k]);
    return s;
  }

  function applyLang() {
    document.documentElement.lang = state.lang;
    document.querySelectorAll('[data-t]').forEach(el => { el.textContent = t(el.dataset.t); });
    document.querySelectorAll('.lang-btn').forEach(b => b.classList.toggle('active', b.dataset.lang === state.lang));
    if (state.pdf) { renderZones(); updatePager(); showPageStatus(); }
    updateEco();
  }

  function setStatus(msg, cls, node) {
    const el = $('status');
    el.className = 'status' + (cls ? ' ' + cls : '');
    el.textContent = msg || '';
    if (node) el.appendChild(node);
  }

  function setBusy(b) {
    state.busy = b;
    document.querySelectorAll('.toolbar .btn').forEach(x => { x.disabled = b; });
  }

  // ---------------------------------------------------------------- loading
  (function () {
    const tag = [...document.scripts].find(sc => /pdf(\.min)?\.js(\?|$)/.test(sc.src));
    pdfjsLib.GlobalWorkerOptions.workerSrc = tag
      ? tag.src.replace(/pdf(\.min)?\.js(\?.*)?$/, 'pdf.worker.min.js')
      : 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  })();

  async function loadFile(file) {
    if (!file) return;
    setStatus(t('loading'));
    await loadBytes(new Uint8Array(await file.arrayBuffer()), file.name);
  }

  async function loadBytes(bytes, name) {
    const file = { name: name || 'etichetta.pdf' };
    try {
      setBusy(true);
      setStatus(t('loading'));
      if (state.pdf) state.pdf.destroy();
      // PDF.js takes ownership of (detaches) the buffer it receives: give it a copy.
      const pdf = await pdfjsLib.getDocument({ data: bytes.slice() }).promise;
      state.file = file; state.bytes = bytes; state.pdf = pdf; state.cur = 0; state.sel = null;
      state.pages = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        state.pages.push({ vp1: page.getViewport({ scale: 1 }), keeps: [], whites: [], include: true, detect: null, status: null });
      }
      $('drop-zone').hidden = true; $('drop-zone').style.display = 'none';
      $('toolbar').hidden = false; $('eco').hidden = false; $('stage-wrap').hidden = false; $('hint').hidden = false;
      await showPage(0);
      await detectAll();
    } catch (e) {
      console.error(e);
      setStatus(t('error', { e: e.message || e }), 'warn');
    } finally {
      setBusy(false);
    }
  }

  async function detectAll() {
    for (let i = 0; i < state.pages.length; i++) {
      setStatus(t('analyzing', { n: i + 1 }));
      await detectPage(i, false);
    }
    // Pages with no label at all, in a document where other pages do have one,
    // are usually instruction sheets: leave them out of the print by default.
    const any = state.pages.some(p => p.detect && p.detect.method !== 'none');
    state.pages.forEach(p => {
      if (any && p.detect && p.detect.method === 'none') { p.include = false; p.status = 'skipped'; }
    });
    if (state.ink.smart) state.ink.level = smartLevel();
    const first = state.pages.findIndex(p => p.include);
    await showPage(first >= 0 ? first : 0);
  }

  async function detectPage(i, refresh = true) {
    const page = await state.pdf.getPage(i + 1);
    const res = await LabelDetect.analyzePage(page);
    const p = state.pages[i];
    p.detect = res;
    p.keeps = res.keeps.map(k => ({ x: k.x, y: k.y, w: k.w, h: k.h }));
    p.status = res.method === 'none' ? 'notFound' : res.method;
    if (res.method !== 'none') p.include = true;
    if (refresh && state.ink.smart) state.ink.level = smartLevel();
    if (refresh && i === state.cur) { state.sel = null; renderZones(); showPageStatus(); updatePager(); }
  }

  // ---------------------------------------------------------------- ink level / Smart
  /** Detected codes on page i that will be printed, grown by ~1 mm: kept at full ink in Smart mode. */
  function protectFor(i) {
    const p = state.pages[i];
    if (!state.ink.smart || !p || !p.detect) return [];
    const mx = 1 / p.detect.sizeMm.w, my = 1 / p.detect.sizeMm.h;
    const inKeep = c => !p.keeps.length || p.keeps.some(k => {
      const cx = c.x + c.w / 2, cy = c.y + c.h / 2;
      return cx >= k.x && cx <= k.x + k.w && cy >= k.y && cy <= k.y + k.h;
    });
    return p.detect.codes.filter(inKeep).map(c => ({ x: c.x - mx, y: c.y - my, w: c.w + 2 * mx, h: c.h + 2 * my }));
  }

  /**
   * Recommended ink level. Rationale (ISO/IEC 15416 symbol contrast, roughly
   * 80% x ink level for black on white paper): codes need >= ~55-60% contrast,
   * text stays legible to a human down to about half ink.
   *  - codes protected (kept at 100%): 50% for normal text,
   *    60% if there is small text (< 8 pt) or the page is a scan;
   *  - codes not found (cannot be protected): 75% for everything.
   */
  function smartLevel() {
    let lvl = 0.5;
    state.pages.forEach((p, i) => {
      if (!p.include || !p.detect) return;
      if (!protectFor(i).length) { lvl = Math.max(lvl, 0.75); return; }
      if (!p.detect.hasText) lvl = Math.max(lvl, 0.6);
      const hmm = p.detect.sizeMm.h;
      const printed = p.detect.texts.filter(tb => !p.keeps.length || p.keeps.some(k =>
        tb.x + tb.w / 2 >= k.x && tb.x + tb.w / 2 <= k.x + k.w && tb.y + tb.h / 2 >= k.y && tb.y + tb.h / 2 <= k.y + k.h));
      const minH = Math.min(...printed.map(tb => Math.min(tb.h * hmm, tb.w * p.detect.sizeMm.w)));
      if (minH < 2.8) lvl = Math.max(lvl, 0.6);   // 8 pt ~ 2.8 mm
    });
    return lvl;
  }

  function renderVeil() {
    const p = curPage();
    const L = state.ink.level;
    const veil = $('veil');
    if (!p || L >= 1 || !p.include) { veil.setAttribute('d', ''); return; }
    const rects = LabelExport.lightenRects(p.keeps, protectFor(state.cur));
    veil.setAttribute('d', rects.map(r => `M${r.x} ${r.y}h${r.w}v${r.h}h${-r.w}Z`).join(''));
    veil.setAttribute('fill-opacity', String(1 - L));
  }

  // darkness grid of the current page (from the preview), for the saving estimate
  let inkGrid = null;
  function buildInkGrid(canvas) {
    const GW = 160, GH = Math.max(1, Math.round(GW * canvas.height / canvas.width));
    const c = document.createElement('canvas');
    c.width = GW; c.height = GH;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(canvas, 0, 0, GW, GH);
    const d = ctx.getImageData(0, 0, GW, GH).data;
    const g = new Float32Array(GW * GH);
    for (let i = 0; i < g.length; i++) g[i] = 1 - (0.299 * d[4 * i] + 0.587 * d[4 * i + 1] + 0.114 * d[4 * i + 2]) / 255;
    inkGrid = { GW, GH, g };
  }

  function estimateSaving() {
    const p = curPage();
    if (!inkGrid || !p) return null;
    if (!p.include) return 100;
    const { GW, GH, g } = inkGrid;
    const inside = (list, x, y) => list.some(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
    const prot = protectFor(state.cur);
    let total = 0, printed = 0;
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const v = g[j * GW + i];
      if (v <= 0.02) continue;
      total += v;
      const x = (i + 0.5) / GW, y = (j + 0.5) / GH;
      if (p.keeps.length && !inside(p.keeps, x, y)) continue;
      if (inside(p.whites, x, y)) continue;
      printed += inside(prot, x, y) ? v : v * state.ink.level;
    }
    return total ? Math.max(0, Math.round(100 * (1 - printed / total))) : 0;
  }

  function updateEco() {
    const pct = Math.round(state.ink.level * 100);
    $('ink-range').value = pct;
    $('ink-val').textContent = pct + '%';
    $('chk-smart').checked = state.ink.smart;
    $('chk-smart').parentElement.title = t('smartTip');
    if (!state.pdf) return;
    renderVeil();
    const parts = [];
    const sv = estimateSaving();
    if (sv !== null) parts.push(t('ecoSaving', { n: sv }));
    const p = curPage();
    const hasCodes = p && p.detect && p.detect.codes.length;
    if (state.ink.smart && protectFor(state.cur).length) parts.push(t('ecoSmart', { n: Math.round(smartLevel() * 100) }));
    else if (state.ink.level < 0.7 && state.ink.smart) parts.push(t('ecoNoCodes'));
    else if (state.ink.level < 0.7 && hasCodes) parts.push(t('ecoCodesRisk'));
    $('eco-info').innerHTML = parts.join(' ');
    $('eco-info').classList.toggle('warn', state.ink.level < 0.7 && !(state.ink.smart && protectFor(state.cur).length));
  }

  function showPageStatus() {
    const p = state.pages[state.cur];
    if (!p || !p.status) return setStatus('');
    if (p.status === 'skipped' && !p.include) return setStatus(t('skipped'), 'warn');
    if (p.status === 'codes') {
      const c = p.detect.codes;
      const n1 = c.filter(x => x.type === '1d').length, n2 = c.filter(x => x.type === '2d').length;
      const parts = [];
      if (n1) parts.push(t(n1 > 1 ? 'c1dp' : 'c1d', { n: n1 }));
      if (n2) parts.push(t('c2d', { n: n2 }));
      if (p.detect.keeps.some(k => k.kind === 'frame')) parts.push(t('frame'));
      return setStatus(t('found', { codes: parts.join(', ') }), 'ok');
    }
    if (p.status === 'text') return setStatus(t('foundText'), 'warn');
    if (p.status === 'notFound' || p.status === 'skipped') return setStatus(t('notFound'), 'warn');
    setStatus('');
  }

  // ---------------------------------------------------------------- preview
  let renderTask = null, renderedW = 0;

  async function showPage(i) {
    state.cur = i; state.sel = null;
    await renderPreview(true);
    renderZones(); updatePager(); showPageStatus();
  }

  async function renderPreview(force) {
    const stage = $('stage');
    const cssW = stage.clientWidth || 600;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const targetW = Math.min(2600, Math.round(cssW * dpr));
    if (!force && Math.abs(targetW - renderedW) < 40) return;
    const page = await state.pdf.getPage(state.cur + 1);
    const vp1 = page.getViewport({ scale: 1 });
    const vp = page.getViewport({ scale: targetW / vp1.width });
    if (renderTask) { try { renderTask.cancel(); } catch (e) { /* ignore */ } }
    const off = document.createElement('canvas');
    off.width = Math.round(vp.width); off.height = Math.round(vp.height);
    const ctx = off.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, off.width, off.height);
    renderTask = page.render({ canvasContext: ctx, viewport: vp });
    try { await renderTask.promise; } catch (e) { if (e && e.name === 'RenderingCancelledException') return; throw e; }
    renderTask = null;
    const canvas = $('pdf-canvas');
    canvas.width = off.width; canvas.height = off.height;
    canvas.getContext('2d').drawImage(off, 0, 0);
    renderedW = targetW;
    buildInkGrid(off);
  }

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    if (!state.pdf) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => renderPreview(false), 200);
  });

  // ---------------------------------------------------------------- zones
  const HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
  const MIN = 0.02;
  const SVGNS = 'http://www.w3.org/2000/svg';

  function curPage() { return state.pages[state.cur]; }
  function listOf(kind) { return kind === 'keep' ? curPage().keeps : curPage().whites; }

  function renderZones() {
    const p = curPage();
    if (!p) return;
    const zones = $('zones');
    zones.textContent = '';
    for (const kind of ['keep', 'white']) {
      listOf(kind).forEach((z, idx) => {
        const el = document.createElement('div');
        el.className = 'zone ' + kind;
        el.dataset.kind = kind; el.dataset.idx = idx;
        el.tabIndex = 0;
        if (state.sel && state.sel.kind === kind && state.sel.idx === idx) el.classList.add('selected');
        const tag = document.createElement('span');
        tag.className = 'tag'; tag.textContent = t(kind);
        const del = document.createElement('button');
        del.className = 'del'; del.textContent = '×'; del.title = t('del');
        del.addEventListener('pointerdown', e => e.stopPropagation());
        del.addEventListener('click', e => { e.stopPropagation(); removeZone(kind, idx); });
        el.append(tag, del);
        for (const h of HANDLES) {
          const hd = document.createElement('div');
          hd.className = 'handle'; hd.dataset.h = h;
          el.appendChild(hd);
        }
        el.addEventListener('pointerdown', onZonePointerDown);
        el.addEventListener('keydown', onZoneKey);
        el.addEventListener('focus', () => select(kind, idx, false));
        zones.appendChild(el);
        placeZone(el, z);
      });
    }
    renderMask();
    renderDebug();
    updateEco();
  }

  function placeZone(el, z) {
    el.style.left = (z.x * 100) + '%';
    el.style.top = (z.y * 100) + '%';
    el.style.width = (z.w * 100) + '%';
    el.style.height = (z.h * 100) + '%';
    el.classList.toggle('tag-inside', z.y < 0.03);
  }

  function renderMask() {
    const p = curPage();
    const holes = $('mask-holes');
    holes.textContent = '';
    for (const k of p.keeps) {
      const r = document.createElementNS(SVGNS, 'rect');
      r.setAttribute('x', k.x); r.setAttribute('y', k.y); r.setAttribute('width', k.w); r.setAttribute('height', k.h);
      r.setAttribute('fill', '#000');
      holes.appendChild(r);
    }
    // with no keep area nothing is whitened (except explicit white zones)
    $('mask-fill').style.display = p.keeps.length ? '' : 'none';
    // an excluded page is shown fully whitened
    if (!p.include) { $('mask-fill').style.display = ''; holes.textContent = ''; }
    const wr = $('white-rects');
    wr.textContent = '';
    for (const w of p.whites) {
      const r = document.createElementNS(SVGNS, 'rect');
      r.setAttribute('class', 'white-rect');
      r.setAttribute('x', w.x); r.setAttribute('y', w.y); r.setAttribute('width', w.w); r.setAttribute('height', w.h);
      wr.appendChild(r);
    }
  }

  function renderDebug() {
    const g = $('debug-layer');
    g.textContent = '';
    const d = curPage().detect;
    if (!DEBUG || !d) return;
    const add = (r, color, dash) => {
      const e = document.createElementNS(SVGNS, 'rect');
      e.setAttribute('x', r.x); e.setAttribute('y', r.y); e.setAttribute('width', r.w); e.setAttribute('height', r.h);
      e.setAttribute('fill', 'none'); e.setAttribute('stroke', color); e.setAttribute('stroke-width', '2');
      e.setAttribute('vector-effect', 'non-scaling-stroke');
      if (dash) e.setAttribute('stroke-dasharray', '4 3');
      g.appendChild(e);
    };
    d.blocks.forEach(b => add(b, b.instructions ? '#c026d3' : '#999', true));
    d.lines.forEach(l => add(l, l.dashed ? '#0ea5e9' : '#2563eb'));
    d.codes.forEach(c => add(c, c.type === '1d' ? '#16a34a' : '#ea580c'));
  }

  function select(kind, idx, rerender = true) {
    state.sel = { kind, idx };
    if (rerender) renderZones();
    else document.querySelectorAll('.zone').forEach(el =>
      el.classList.toggle('selected', el.dataset.kind === kind && +el.dataset.idx === idx));
  }

  function removeZone(kind, idx) {
    listOf(kind).splice(idx, 1);
    state.sel = null;
    renderZones();
  }

  function addZone(kind, z) {
    const list = listOf(kind);
    list.push(z);
    curPage().include = true;
    state.sel = { kind, idx: list.length - 1 };
    renderZones(); updatePager();
  }

  function clampZone(z) {
    z.w = Math.min(1, Math.max(MIN, z.w));
    z.h = Math.min(1, Math.max(MIN, z.h));
    z.x = Math.min(1 - z.w, Math.max(0, z.x));
    z.y = Math.min(1 - z.h, Math.max(0, z.y));
  }

  let drag = null;
  function onZonePointerDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    const el = e.currentTarget;
    const kind = el.dataset.kind, idx = +el.dataset.idx;
    const z = listOf(kind)[idx];
    const h = e.target.classList.contains('handle') ? e.target.dataset.h : null;
    const rect = $('stage').getBoundingClientRect();
    drag = { el, z, h, sx: e.clientX, sy: e.clientY, o: { ...z }, W: rect.width, H: rect.height, id: e.pointerId };
    el.setPointerCapture(e.pointerId);
    select(kind, idx, false);
    el.focus({ preventScroll: true });
    e.preventDefault();
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerup', onPointerUp);
    el.addEventListener('pointercancel', onPointerUp);
  }

  function onPointerMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = (e.clientX - drag.sx) / drag.W, dy = (e.clientY - drag.sy) / drag.H;
    const o = drag.o, z = drag.z;
    if (!drag.h) {
      z.x = Math.min(1 - o.w, Math.max(0, o.x + dx));
      z.y = Math.min(1 - o.h, Math.max(0, o.y + dy));
    } else {
      let x0 = o.x, y0 = o.y, x1 = o.x + o.w, y1 = o.y + o.h;
      if (drag.h.includes('w')) x0 = Math.min(x1 - MIN, Math.max(0, x0 + dx));
      if (drag.h.includes('e')) x1 = Math.max(x0 + MIN, Math.min(1, x1 + dx));
      if (drag.h.includes('n')) y0 = Math.min(y1 - MIN, Math.max(0, y0 + dy));
      if (drag.h.includes('s')) y1 = Math.max(y0 + MIN, Math.min(1, y1 + dy));
      z.x = x0; z.y = y0; z.w = x1 - x0; z.h = y1 - y0;
    }
    placeZone(drag.el, z);
    renderMask(); renderVeil();
  }

  function onPointerUp(e) {
    if (!drag) return;
    updateEco();
    const el = drag.el;
    el.removeEventListener('pointermove', onPointerMove);
    el.removeEventListener('pointerup', onPointerUp);
    el.removeEventListener('pointercancel', onPointerUp);
    try { el.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    drag = null;
  }

  function onZoneKey(e) {
    const el = e.currentTarget;
    const kind = el.dataset.kind, idx = +el.dataset.idx;
    const z = listOf(kind)[idx];
    const step = e.shiftKey ? 0.01 : 0.002;
    const k = e.key;
    if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); removeZone(kind, idx); return; }
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[k];
    if (!d) return;
    e.preventDefault();
    if (e.altKey) { z.w += d[0]; z.h += d[1]; } else { z.x += d[0]; z.y += d[1]; }
    clampZone(z);
    placeZone(el, z); renderMask(); updateEco();
  }

  // ---------------------------------------------------------------- pager
  function updatePager() {
    const n = state.pages.length;
    $('pager').hidden = n <= 1 && curPage().include;
    $('pg-label').textContent = t('page', { n: state.cur + 1, t: n });
    $('pg-prev').disabled = state.cur === 0;
    $('pg-next').disabled = state.cur >= n - 1;
    $('pg-include').checked = curPage().include;
    $('stage').classList.toggle('excluded', !curPage().include);
  }

  $('pg-prev').addEventListener('click', () => state.cur > 0 && showPage(state.cur - 1));
  $('pg-next').addEventListener('click', () => state.cur < state.pages.length - 1 && showPage(state.cur + 1));
  $('pg-include').addEventListener('change', e => {
    curPage().include = e.target.checked;
    if (curPage().status === 'skipped' && e.target.checked) curPage().status = 'notFound';
    renderZones(); updatePager(); showPageStatus();
  });

  // ---------------------------------------------------------------- output
  async function buildOutput() {
    if (!state.pages.some(p => p.include)) { setStatus(t('noPages'), 'warn'); return null; }
    setStatus(t('building'));
    const out = await LabelExport.buildPdf(state.bytes, state.pages, { level: state.ink.level, protect: protectFor });
    showPageStatus();
    return new Blob([out], { type: 'application/pdf' });
  }

  function outName() {
    const base = (state.file && state.file.name || 'etichetta.pdf').replace(/\.pdf$/i, '');
    return base + '_toner-saver.pdf';
  }

  async function blobToBase64(blob) {
    const buf = new Uint8Array(await blob.arrayBuffer());
    let s = '';
    for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    return btoa(s);
  }

  async function nativeCall(fn) {
    try {
      setBusy(true);
      const blob = await buildOutput();
      if (!blob) return;
      NATIVE[fn](await blobToBase64(blob), outName());
    } catch (e) {
      console.error(e); setStatus(t('error', { e: e.message || e }), 'warn');
    } finally { setBusy(false); }
  }

  async function share() {
    if (NATIVE) return nativeCall('sharePdf');
    try {
      setBusy(true);
      const blob = await buildOutput();
      if (!blob) return;
      const f = new File([blob], outName(), { type: 'application/pdf' });
      await navigator.share({ files: [f], title: outName() });
    } catch (e) {
      if (e && e.name !== 'AbortError') { console.error(e); setStatus(t('error', { e: e.message || e }), 'warn'); }
    } finally { setBusy(false); }
  }

  async function download() {
    if (NATIVE) return nativeCall('savePdf');
    try {
      setBusy(true);
      const blob = await buildOutput();
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = outName();
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) {
      console.error(e); setStatus(t('error', { e: e.message || e }), 'warn');
    } finally { setBusy(false); }
  }

  async function print() {
    if (NATIVE) return nativeCall('printPdf');
    // Mobile browsers cannot print a PDF from an iframe: open it in a new tab
    // (opened synchronously so it is not treated as a popup) and print from there.
    const win = isMobile ? window.open('', '_blank') : null;
    try {
      setBusy(true);
      const blob = await buildOutput();
      if (!blob) { if (win) win.close(); return; }
      const url = URL.createObjectURL(blob);
      if (win) { win.location.href = url; return; }
      let frame = $('print-frame');
      if (frame) frame.remove();
      frame = document.createElement('iframe');
      frame.id = 'print-frame';
      frame.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none';
      frame.onload = () => setTimeout(() => {
        try {
          frame.contentWindow.focus();
          frame.contentWindow.print();
        } catch (e) {
          const a = document.createElement('a');
          a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.className = 'notice-link'; a.textContent = t('openPdf');
          setStatus(t('printFallback'), 'warn', a);
        }
      }, 250);
      frame.src = url;
      document.body.appendChild(frame);
    } catch (e) {
      if (win) win.close();
      console.error(e); setStatus(t('error', { e: e.message || e }), 'warn');
    } finally { setBusy(false); }
  }

  // ---------------------------------------------------------------- wiring
  document.querySelectorAll('.lang-btn').forEach(b => b.addEventListener('click', () => { state.lang = b.dataset.lang; applyLang(); }));
  $('file-input').addEventListener('change', e => { loadFile(e.target.files[0]); e.target.value = ''; });
  $('file-input-dz').addEventListener('change', e => { loadFile(e.target.files[0]); e.target.value = ''; });
  const dz = $('drop-zone');
  dz.addEventListener('click', () => $('file-input-dz').click());
  dz.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('file-input-dz').click(); } });
  ['dragover', 'dragenter'].forEach(ev => document.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('drag-over'); }));
  document.addEventListener('dragleave', e => { if (!e.relatedTarget) dz.classList.remove('drag-over'); });
  document.addEventListener('drop', e => {
    e.preventDefault(); dz.classList.remove('drag-over');
    const f = e.dataTransfer && e.dataTransfer.files[0];
    if (f) loadFile(f);
  });

  $('btn-detect').addEventListener('click', async () => {
    if (!state.pdf) return;
    try { setBusy(true); setStatus(t('analyzing', { n: state.cur + 1 })); await detectPage(state.cur); }
    catch (e) { console.error(e); setStatus(t('error', { e: e.message || e }), 'warn'); }
    finally { setBusy(false); }
  });
  $('btn-add-keep').addEventListener('click', () => addZone('keep', { x: 0.1, y: 0.1, w: 0.8, h: 0.4 }));
  $('btn-add-white').addEventListener('click', () => addZone('white', { x: 0.3, y: 0.3, w: 0.4, h: 0.15 }));
  $('btn-preset').addEventListener('click', () => {
    curPage().keeps = [{ x: 0, y: 0.57, w: 1, h: 0.43 }];
    curPage().include = true; state.sel = null;
    renderZones(); updatePager();
  });
  $('ink-range').addEventListener('input', e => {
    state.ink.level = (+e.target.value) / 100;
    updateEco(); saveInk();
  });
  $('chk-smart').addEventListener('change', e => {
    state.ink.smart = e.target.checked;
    state.ink.level = state.ink.smart ? smartLevel() : 1;
    updateEco(); saveInk();
  });
  $('chk-preview').addEventListener('change', e => { state.preview = e.target.checked; $('stage').classList.toggle('preview', state.preview); });
  $('btn-download').addEventListener('click', download);
  $('btn-print').addEventListener('click', print);
  $('btn-share').addEventListener('click', share);
  {
    let canShare = !!NATIVE;
    try { canShare = canShare || (!!navigator.canShare && navigator.canShare({ files: [new File([''], 'x.pdf', { type: 'application/pdf' })] })); } catch (e) { /* no */ }
    $('btn-share').hidden = !canShare;
    if (NATIVE) { $('btn-download').dataset.t = 'save'; document.body.classList.add('native'); }
    if (NATIVE && NATIVE.appInfo) {
      const v = document.createElement('p');
      v.className = 'hint app-version';
      v.textContent = 'Toner Saver ' + NATIVE.appInfo();
      $('app').appendChild(v);
    }
  }

  // PDFs shared/opened with the Android app
  function base64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function takeNativePdf() {
    if (!NATIVE || !NATIVE.takePendingPdf) return;
    const raw = NATIVE.takePendingPdf();
    if (!raw) return;
    const { name, data } = JSON.parse(raw);
    loadBytes(base64ToBytes(data), name);
  }
  window.__tonerSaverNativePdf = takeNativePdf;
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p' && state.pdf) { e.preventDefault(); print(); }
  });
  document.addEventListener('pointerdown', e => {
    if (state.sel && !e.target.closest('.zone') && !e.target.closest('.toolbar')) { state.sel = null; renderZones(); }
  });

  applyLang();
  takeNativePdf();
  window.__tonerSaver = { state, loadFile, loadBytes, detectPage, buildOutput }; // used by automated tests
})();
