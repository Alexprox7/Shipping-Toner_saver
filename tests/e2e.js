// Browser test of the whole app (needs Playwright): node tests/e2e.js [output-dir]
// Writes the produced PDFs and the README screenshots to output-dir.
const { chromium } = require('playwright');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert');
const root = path.join(__dirname, '..'), out = path.resolve(process.argv[2] || 'e2e-out');
const fx = n => path.join(__dirname, 'fixtures', n + '.pdf');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const server = http.createServer((q, r) => {
    const f = path.join(root, path.normalize(new URL(q.url, 'http://x').pathname.replace(/\/$/, '/index.html')));
    if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
  }).listen(0);
  const url = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch();
  const errors = [];
  async function open(opts, init) {
    const ctx = await browser.newContext({ deviceScaleFactor: 2, viewport: { width: 1000, height: 1000 }, locale: 'en-GB', ...opts });
    await ctx.route('https://cdnjs.cloudflare.com/**', r => r.fulfill({ path: path.join(root, 'android/vendor', path.basename(r.request().url())), contentType: 'text/javascript' }));
    const page = await ctx.newPage();
    page.setDefaultTimeout(8000);
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => m.type() === 'error' && !/favicon|404/.test(m.text()) && errors.push(m.text()));
    if (init) await page.addInitScript(init);
    await page.goto(url);
    return page;
  }
  const idle = p => p.waitForFunction(() => __tonerSaver.state.docs.length && !__tonerSaver.state.busy);
  const info = async (p, re) => { await p.waitForFunction(r => new RegExp(r).test(document.getElementById('layout-info').textContent), re.source); return p.textContent('#layout-info'); };
  const save = async (p, name) => {
    const b64 = await p.evaluate(async () => { const b = await __tonerSaver.buildOutput(); let s = ''; new Uint8Array(await b.arrayBuffer()).forEach(c => { s += String.fromCharCode(c); }); return btoa(s); });
    fs.writeFileSync(path.join(out, name), Buffer.from(b64, 'base64'));
  };

  async function desktop() {
  const p = await open();
  assert.equal(await p.textContent('#sel-paper option:checked'), 'Original');
  await p.setInputFiles('#file-input-dz', [fx('half-1'), fx('half-2')]); await idle(p);
  await save(p, 'original.pdf');
  await p.selectOption('#sel-paper', 'a4');
  console.log('A4 x2     ', await info(p, /Labels: 2 .* Sheets: 1 .* 100%/));
  await save(p, 'a4-two.pdf');
  await p.evaluate(() => { document.getElementById('chk-smart').click(); });
  await p.waitForTimeout(1200);
  await p.screenshot({ path: path.join(out, 'desktop-a4.png') });
  await save(p, 'a4-smart.pdf');
  await p.setInputFiles('#file-input-add', [fx('rotated')]); await idle(p);
  console.log('A4 x3     ', await info(p, /Labels: 3 .* Sheets: 2/));
  await save(p, 'a4-three.pdf');
  await p.click('#pg-remove');
  await info(p, /Labels: 2 .* Sheets: 1/);
  assert.equal(await p.evaluate(() => __tonerSaver.state.docs.length), 2);
  await p.setInputFiles('#file-input', [1, 2, 3, 4].map(() => fx('small'))); await idle(p);
  console.log('A4 x4     ', await info(p, /Labels: 4 .* Sheets: 1 .* at least 9\d%/));
  await save(p, 'a4-four.pdf');
  assert.ok(await p.evaluate(() => __tonerSaver.state.pages.every(x => x.keeps[0].h > 0.99)), 'label-sized page kept whole');
  assert.ok(await p.evaluate(() => __tonerSaver.state.pages.every(x => x.detect.codes.length === 2)), 'barcode and QR both found');
  await p.selectOption('#sel-paper', '10x15');
  console.log('10x15 x4  ', await info(p, /Labels: 4 .* Sheets: 4 .* 100%/));
  await save(p, '10x15-small.pdf');
  await p.selectOption('#sel-paper', 'a4');
  await p.uncheck('#chk-compact'); console.log('no compact', await info(p, /Labels: 4 .* Sheets: 2 .* 100%/));
  await p.setInputFiles('#file-input', [fx('half-1'), fx('rotated')]); await idle(p);
  for (const f of ['10x15', '4x6', 'letter']) {
    await p.selectOption('#sel-paper', f);
    await p.waitForTimeout(1200);
    console.log(f.padEnd(10), await p.textContent('#layout-info'), '|', await p.textContent('#eco-info'));
    assert.equal(await p.isDisabled('#ink-range'), f !== 'letter');
    await save(p, f + '.pdf');
  }
  await p.reload();
  assert.equal(await p.inputValue('#sel-paper'), 'letter', 'format is remembered');

  }

  // phone, Italian, with a stand-in for the Android bridge
  async function phone() {
  const p = await open({ viewport: { width: 390, height: 844 }, locale: 'it-IT', isMobile: true, hasTouch: true }, () => {
    window.queue = []; window.printed = [];
    window.TonerSaverNative = { takePendingPdf: () => window.queue.shift() || '', printPdf: (d, n) => printed.push([n]), printPdfSized: (d, n, ...r) => printed.push([n, ...r]) };
  });
  const share = (...n) => p.evaluate(l => { queue.push(...l); __tonerSaverNativePdf(); }, n.map(x => JSON.stringify({ name: x + '.pdf', data: fs.readFileSync(fx(x)).toString('base64') })));
  await share('half-1'); await idle(p);
  await share('half-2'); await p.click('#ask-add [value=add]');
  await p.waitForFunction(() => __tonerSaver.state.docs.length === 2 && !__tonerSaver.state.busy);
  await share('small'); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  assert.equal(await p.evaluate(() => __tonerSaver.state.docs.length), 2, 'cancel leaves the open labels alone');
  await p.selectOption('#sel-paper', '10x15');
  console.log('phone     ', await info(p, /Etichette: 2 · Fogli: 2/));
  await p.waitForTimeout(800);
  await p.screenshot({ path: path.join(out, 'phone-10x15.png') });
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scrolling');
  await p.click('#btn-print'); await p.waitForFunction(() => printed.length);
  assert.deepEqual(await p.evaluate(() => printed), [['etichette-2_toner-saver.pdf', '10x15', 3937, 5906]]);

  }

  await Promise.all([desktop(), phone()]);
  assert.deepEqual(errors, []);
  await browser.close(); server.close();
  console.log('OK');
})().catch(e => { console.error(e); process.exit(1); });
