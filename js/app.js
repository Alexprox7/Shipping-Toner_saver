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
      addPdf: '+ Aggiungi PDF', removePdf: 'Rimuovi questo PDF',
      paper: 'Formato di stampa', paperOriginal: 'Originale', paperA4: 'A4, più etichette per foglio',
      paperLetter: 'Letter, più etichette per foglio', paper10x15: '10×15 cm, stampante termica', paper4x6: '4×6″, stampante termica',
      compact: 'Riduci fino al 90% per risparmiare fogli',
      sheetInfo: 'Etichette: {l} · Fogli: {s} · Scala: {p}.', sheetMin: 'almeno {n}%',
      sheetSmall: 'Etichetta molto ridotta: prova a leggere i codici col telefono prima di spedire.',
      ecoThermal: 'Le stampanti termiche non usano inchiostro e non stampano grigi: qui il nero resta al 100%.',
      askAdd: 'Ci sono già etichette aperte. Cosa vuoi fare con il nuovo PDF?', askReplace: 'Sostituisci', askAppend: 'Aggiungi',
      encrypted: 'Un PDF è protetto e non può essere impaginato: aprilo da solo e usa il formato “Originale”.',
      labels: 'etichette',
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
      addPdf: '+ Add PDF', removePdf: 'Remove this PDF',
      paper: 'Print format', paperOriginal: 'Original', paperA4: 'A4, several labels per sheet',
      paperLetter: 'Letter, several labels per sheet', paper10x15: '10×15 cm, thermal printer', paper4x6: '4×6″, thermal printer',
      compact: 'Shrink down to 90% to save sheets',
      sheetInfo: 'Labels: {l} · Sheets: {s} · Scale: {p}.', sheetMin: 'at least {n}%',
      sheetSmall: 'Label much smaller than the original: try scanning the codes with your phone before shipping.',
      ecoThermal: 'Thermal printers use no ink and cannot print grey: black stays at 100% here.',
      askAdd: 'Some labels are already open. What should happen to the new PDF?', askReplace: 'Replace', askAppend: 'Add',
      encrypted: 'One PDF is protected and cannot be rearranged: open it on its own and use the “Original” format.',
      labels: 'labels',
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
    docs: [],    // {name, bytes, pdf}
    pages: [],   // all pages of all documents: {doc, num, vp1, keeps:[], whites:[], include, detect, status}
    cur: 0, sel: null, preview: false, busy: false,
    layout: { paper: 'original', compact: true },
    ink: { level: 1, smart: false }   // level 0..1: 1 = unchanged, 0 = blank page
  };
  try {
    const saved = JSON.parse(localStorage.getItem('tonerSaver.ink') || 'null');
    if (saved && typeof saved.level === 'number') state.ink = { level: Math.min(1, Math.max(0, saved.level)), smart: !!saved.smart };
  } catch (e) { /* storage unavailable */ }
  try {
    const saved = JSON.parse(localStorage.getItem('tonerSaver.layout') || 'null');
    if (saved && (saved.paper === 'original' || LabelLayout.PAPERS[saved.paper])) state.layout = { paper: saved.paper, compact: saved.compact !== false };
  } catch (e) { /* storage unavailable */ }
  function saveLayout() { try { localStorage.setItem('tonerSaver.layout', JSON.stringify(state.layout)); } catch (e) { /* ignore */ } }
  const paper = () => LabelLayout.PAPERS[state.layout.paper] || null;   // null = original pages
  /** Ink level actually printed: thermal printers cannot render grey. */
  const inkNow = () => paper() && paper().thermal ? 1 : state.ink.level;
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
    if (state.docs.length) { renderZones(); updatePager(); showPageStatus(); }
    updateEco(); updateLayout();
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

  const errorText = e => e && e.code === 'encrypted' ? t('encrypted') : t('error', { e: e && e.message || e });

  async function loadFiles(files, append) {
    const list = [...files];
    if (!list.length) return;
    setStatus(t('loading'));
    try {
      const items = [];
      for (const f of list) items.push({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) });
      await loadDocs(items, append);
    } catch (e) {
      console.error(e); setStatus(errorText(e), 'warn');
    }
  }

  /** For PDFs that arrive by drop or from Android: ask before touching the open ones. Null = cancelled. */
  function askAppend() {
    if (!state.docs.length) return Promise.resolve(false);
    const dlg = $('ask-add');
    if (dlg.open) return Promise.resolve(null);
    dlg.returnValue = '';
    dlg.showModal();
    return new Promise(done => dlg.addEventListener('close', () =>
      done(dlg.returnValue ? dlg.returnValue === 'add' : null), { once: true }));
  }

  /** @param {Array<{name, bytes}>} items */
  async function loadDocs(items, append) {
    if (state.busy) return;
    const opened = [];
    try {
      setBusy(true);
      setStatus(t('loading'));
      const pages = [];
      for (const it of items) {
        // PDF.js takes ownership of (detaches) the buffer it receives: give it a copy.
        const doc = { name: it.name || 'etichetta.pdf', bytes: it.bytes, pdf: await pdfjsLib.getDocument({ data: it.bytes.slice() }).promise };
        opened.push(doc);
        for (let i = 1; i <= doc.pdf.numPages; i++) {
          const page = await doc.pdf.getPage(i);
          pages.push({ doc, num: i, vp1: page.getViewport({ scale: 1 }), keeps: [], whites: [], include: true, detect: null, status: null });
        }
      }
      // everything opened fine: only now replace what was there
      if (!append) { state.docs.forEach(d => d.pdf.destroy()); state.docs = []; state.pages = []; }
      const from = state.pages.length;
      state.docs.push(...opened.splice(0)); state.pages.push(...pages); state.sel = null;
      $('drop-zone').hidden = true;
      for (const id of ['toolbar', 'eco', 'layout', 'stage-wrap', 'hint']) $(id).hidden = false;
      await showPage(from);
      await detectFrom(from);
    } catch (e) {
      console.error(e);
      opened.forEach(d => d.pdf.destroy());
      setStatus(errorText(e), 'warn');
    } finally {
      setBusy(false);
      updateLayout();
    }
  }

  async function removeDoc(doc) {
    if (state.busy || state.docs.length < 2) return;
    try {
      setBusy(true);
      state.docs = state.docs.filter(d => d !== doc);
      state.pages = state.pages.filter(p => p.doc !== doc);
      if (state.ink.smart) state.ink.level = smartLevel();
      await showPage(Math.min(state.cur, state.pages.length - 1));
      doc.pdf.destroy();
    } finally { setBusy(false); updateLayout(); }
  }

  async function detectFrom(from) {
    const added = state.pages.slice(from);
    for (let i = from; i < state.pages.length; i++) {
      setStatus(t('analyzing', { n: i + 1 }));
      await detectPage(i, false);
    }
    // Pages with no label at all, in a document where other pages do have one,
    // are usually instruction sheets: leave them out of the print by default.
    added.forEach(p => {
      const any = added.some(q => q.doc === p.doc && q.detect.method !== 'none');
      if (any && p.detect.method === 'none') { p.include = false; p.status = 'skipped'; }
    });
    if (state.ink.smart) state.ink.level = smartLevel();
    const first = added.findIndex(p => p.include);
    await showPage(from + Math.max(0, first));
  }

  async function detectPage(i, refresh = true) {
    const page = await state.pages[i].doc.pdf.getPage(state.pages[i].num);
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
    const L = inkNow();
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
      printed += inside(prot, x, y) ? v : v * inkNow();
    }
    return total ? Math.max(0, Math.round(100 * (1 - printed / total))) : 0;
  }

  function updateEco() {
    const L = inkNow(), thermal = !!(paper() && paper().thermal);
    const pct = Math.round(L * 100);
    $('ink-range').disabled = $('chk-smart').disabled = thermal;
    $('ink-range').value = pct;
    $('ink-val').textContent = pct + '%';
    $('chk-smart').checked = state.ink.smart;
    $('chk-smart').parentElement.title = t('smartTip');
    if (!state.docs.length) return;
    renderVeil();
    scheduleSheets();
    const parts = [];
    const sv = estimateSaving();
    if (sv !== null && !thermal) parts.push(t('ecoSaving', { n: sv }));
    const p = curPage();
    const hasCodes = p && p.detect && p.detect.codes.length;
    if (thermal) parts.push(t('ecoThermal'));
    else if (state.ink.smart && protectFor(state.cur).length) parts.push(t('ecoSmart', { n: Math.round(smartLevel() * 100) }));
    else if (L < 0.7 && state.ink.smart) parts.push(t('ecoNoCodes'));
    else if (L < 0.7 && hasCodes) parts.push(t('ecoCodesRisk'));
    $('eco-info').innerHTML = parts.join(' ');
    $('eco-info').classList.toggle('warn', L < 0.7 && !(state.ink.smart && protectFor(state.cur).length));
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
    const page = await curPage().doc.pdf.getPage(curPage().num);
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
    if (!state.docs.length) return;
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
    const many = state.docs.length > 1;
    $('pg-label').textContent = t('page', { n: state.cur + 1, t: n }) + (many ? ' · ' + curPage().doc.name : '');
    $('pg-remove').hidden = !many;
    $('pg-prev').disabled = state.cur === 0;
    $('pg-next').disabled = state.cur >= n - 1;
    $('pg-include').checked = curPage().include;
    $('stage').classList.toggle('excluded', !curPage().include);
  }

  $('pg-prev').addEventListener('click', () => state.cur > 0 && showPage(state.cur - 1));
  $('pg-next').addEventListener('click', () => state.cur < state.pages.length - 1 && showPage(state.cur + 1));
  $('pg-remove').addEventListener('click', () => removeDoc(curPage().doc));
  $('pg-include').addEventListener('change', e => {
    curPage().include = e.target.checked;
    if (curPage().status === 'skipped' && e.target.checked) curPage().status = 'notFound';
    renderZones(); updatePager(); showPageStatus();
  });

  // ---------------------------------------------------------------- output
  async function buildOutput() {
    if (!state.pages.some(p => p.include)) { setStatus(t('noPages'), 'warn'); return null; }
    setStatus(t('building'));
    const out = await buildBytes();
    showPageStatus();
    return new Blob([out.bytes], { type: 'application/pdf' });
  }

  /** @returns {Promise<{bytes, labels?, sheets?, minScale?}>} the PDF to print, in the chosen format */
  async function buildBytes() {
    const done = [];
    for (const doc of state.docs) {
      const pages = state.pages.filter(p => p.doc === doc);
      if (!pages.some(p => p.include)) continue;
      const bytes = await LabelExport.buildPdf(doc.bytes, pages,
        { level: inkNow(), protect: i => protectFor(state.pages.indexOf(pages[i])) });
      done.push({ bytes, pages: pages.filter(p => p.include) });
    }
    if (!paper()) return { bytes: await LabelLayout.merge(done.map(d => d.bytes)) };
    return LabelLayout.compose(done, state.layout.paper, state.layout.compact);
  }

  // ---------------------------------------------------------------- sheet preview
  const MAX_THUMBS = 12;
  let sheetTimer = null, sheetRun = 0, sheetKey = '', sheetRes = null;

  function updateLayout() {
    $('sel-paper').value = state.layout.paper;
    $('chk-compact').checked = state.layout.compact;
    $('compact-wrap').hidden = !paper() || !!paper().thermal;
    showSheetInfo();
    scheduleSheets();
  }

  function showSheetInfo() {
    const r = paper() && sheetRes, el = $('layout-info');
    el.textContent = '';
    el.classList.remove('warn');
    if (!r) return;
    if (r.error) { el.textContent = errorText(r.error); el.classList.add('warn'); return; }
    const pct = Math.floor(r.minScale * 100 + 0.1);
    el.textContent = t('sheetInfo', { l: r.labels, s: r.sheets, p: pct < 100 ? t('sheetMin', { n: pct }) : '100%' });
    if (pct < 80) { el.textContent += ' ' + t('sheetSmall'); el.classList.add('warn'); }
  }

  function scheduleSheets() {
    clearTimeout(sheetTimer);
    if (state.busy || !state.docs.length) return;   // updateLayout() runs again when loading ends
    sheetTimer = setTimeout(refreshSheets, 250);
  }

  async function refreshSheets() {
    const key = JSON.stringify([state.layout, inkNow(), state.ink.smart,
      state.pages.map(p => [state.docs.indexOf(p.doc), p.doc.name, p.doc.bytes.length, p.num, p.include, p.keeps, p.whites])]);
    if (key === sheetKey) return;
    sheetKey = key;
    const run = ++sheetRun, box = $('sheets');
    if (!paper() || !state.pages.some(p => p.include)) {
      sheetRes = null; box.textContent = ''; box.hidden = true; showSheetInfo(); return;
    }
    let pdf = null;
    try {
      const res = await buildBytes();
      const thumbs = [];
      pdf = await pdfjsLib.getDocument({ data: res.bytes }).promise;
      for (let i = 1; i <= Math.min(pdf.numPages, MAX_THUMBS); i++) {
        if (run !== sheetRun) return;
        const page = await pdf.getPage(i);
        const c = document.createElement('canvas');
        const vp = page.getViewport({ scale: 170 * Math.min(window.devicePixelRatio || 1, 3) / page.getViewport({ scale: 1 }).width });
        c.width = Math.round(vp.width); c.height = Math.round(vp.height);
        await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
        thumbs.push(c);
      }
      if (run !== sheetRun) return;
      sheetRes = { labels: res.labels, sheets: res.sheets, minScale: res.minScale };
      box.replaceChildren(...thumbs); box.hidden = false;
    } catch (e) {
      if (run !== sheetRun) return;
      console.error(e);
      sheetRes = { error: e }; box.textContent = ''; box.hidden = true;
    } finally { if (pdf) pdf.destroy(); }
    showSheetInfo();
  }

  function outName() {
    const base = state.docs.length === 1 ? state.docs[0].name.replace(/\.pdf$/i, '') : t('labels') + '-' + state.docs.length;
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
      const data = await blobToBase64(blob);
      if (fn === 'printPdf' && paper() && NATIVE.printPdfSized) {
        const mils = pt => Math.round(pt / 72 * 1000);
        NATIVE.printPdfSized(data, outName(), state.layout.paper, mils(paper().w), mils(paper().h));
      } else NATIVE[fn](data, outName());
    } catch (e) {
      console.error(e); setStatus(errorText(e), 'warn');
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
      if (e && e.name !== 'AbortError') { console.error(e); setStatus(errorText(e), 'warn'); }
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
      console.error(e); setStatus(errorText(e), 'warn');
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
      console.error(e); setStatus(errorText(e), 'warn');
    } finally { setBusy(false); }
  }

  // ---------------------------------------------------------------- wiring
  document.querySelectorAll('.lang-btn').forEach(b => b.addEventListener('click', () => { state.lang = b.dataset.lang; applyLang(); }));
  for (const [id, append] of [['file-input', false], ['file-input-dz', false], ['file-input-add', true]]) {
    // copy the list: clearing the input empties it
    $(id).addEventListener('change', e => { const files = [...e.target.files]; e.target.value = ''; loadFiles(files, append); });
  }
  $('sel-paper').addEventListener('change', e => { state.layout.paper = e.target.value; saveLayout(); updateEco(); updateLayout(); });
  $('chk-compact').addEventListener('change', e => { state.layout.compact = e.target.checked; saveLayout(); updateLayout(); });
  const dz = $('drop-zone');
  dz.addEventListener('click', () => $('file-input-dz').click());
  dz.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('file-input-dz').click(); } });
  ['dragover', 'dragenter'].forEach(ev => document.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('drag-over'); }));
  document.addEventListener('dragleave', e => { if (!e.relatedTarget) dz.classList.remove('drag-over'); });
  document.addEventListener('drop', async e => {
    e.preventDefault(); dz.classList.remove('drag-over');
    const files = e.dataTransfer ? [...e.dataTransfer.files] : [];
    if (!files.length || state.busy) return;
    const append = await askAppend();
    if (append !== null) loadFiles(files, append);
  });

  $('btn-detect').addEventListener('click', async () => {
    if (!state.docs.length) return;
    try { setBusy(true); setStatus(t('analyzing', { n: state.cur + 1 })); await detectPage(state.cur); }
    catch (e) { console.error(e); setStatus(errorText(e), 'warn'); }
    finally { setBusy(false); scheduleSheets(); }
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
  let taking = false;
  async function takeNativePdf() {
    if (!NATIVE || !NATIVE.takePendingPdf || taking) return;
    taking = true;
    try {
      for (;;) {
        // wait for a load in progress, then collect everything that has been shared
        while (state.busy) await new Promise(r => setTimeout(r, 100));
        const items = [];
        for (let raw; (raw = NATIVE.takePendingPdf());) {
          const { name, data } = JSON.parse(raw);
          items.push({ name, bytes: base64ToBytes(data) });
        }
        if (!items.length) return;
        const append = await askAppend();
        if (append !== null) await loadDocs(items, append);
      }
    } finally { taking = false; }
  }
  window.__tonerSaverNativePdf = takeNativePdf;
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p' && state.docs.length) { e.preventDefault(); print(); }
  });
  document.addEventListener('pointerdown', e => {
    if (state.sel && !e.target.closest('.zone') && !e.target.closest('.toolbar')) { state.sel = null; renderZones(); }
  });

  applyLang();
  takeNativePdf();
  window.__tonerSaver = { state, loadFiles, loadDocs, detectPage, buildOutput }; // used by automated tests
})();
