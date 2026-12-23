// Run with: node --test tests/*.test.js
const { test } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
globalThis.PDFLib = require(path.join(__dirname, '../android/vendor/pdf-lib.min.js'));
require('../js/layout.js');
const { pack, compose, merge, mergeOverlaps, PAPERS } = globalThis.LabelLayout;
const MM = 72 / 25.4;
const mm = (w, h) => ({ w: w * MM, h: h * MM });
const times = (n, s) => Array.from({ length: n }, () => ({ ...s }));

function assertValid(res, paperId, sizes) {
  const P = PAPERS[paperId];
  res.placed.forEach((a, i) => {
    assert.ok(a.x >= P.margin - 0.1 && a.y >= P.margin - 0.1, 'inside top/left margin');
    assert.ok(a.x + a.w <= P.w - P.margin + 0.1 && a.y + a.h <= P.h - P.margin + 0.1, 'inside bottom/right margin');
    const long = a.rot ? a.h : a.w;
    assert.ok(Math.abs(long - sizes[i].w * a.scale) < 0.1, 'size follows scale');
    res.placed.forEach((b, j) => {
      if (j <= i || a.sheet !== b.sheet) return;
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      assert.ok(ox <= 0.1 || oy <= 0.1, `pieces ${i} and ${j} overlap`);
    });
  });
}

test('two half-page labels share one A4 at 100%', () => {
  const s = times(2, mm(190, 125));
  const r = pack(s, 'a4', false);
  assertValid(r, 'a4', s);
  assert.equal(r.sheets, 1);
  assert.equal(r.minScale, 1);
});

test('four 10x15 labels need compact mode to share one A4', () => {
  const s = times(4, mm(100, 150));
  assert.ok(pack(s, 'a4', false).sheets > 1);
  const r = pack(s, 'a4', true);
  assertValid(r, 'a4', s);
  assert.equal(r.sheets, 1);
  assert.ok(r.minScale >= 0.9 && r.minScale < 1);
});

test('compact mode does not shrink when no sheet is saved', () => {
  assert.equal(pack(times(2, mm(100, 150)), 'a4', true).minScale, 1);
});

test('thermal: one label per page, rotated and reduced to fit', () => {
  const s = times(3, mm(190, 125));
  const r = pack(s, '10x15', true);
  assertValid(r, '10x15', s);
  assert.equal(r.sheets, 3);
  assert.ok(r.placed.every(p => p.rot));
  assert.ok(r.minScale > 0.7 && r.minScale < 0.8);
});

test('thermal: a page that already has the right size stays at 100%', () => {
  assert.equal(pack([{ ...mm(100, 150), full: true }], '10x15', true).minScale, 1);
  assert.ok(pack([mm(100, 150)], '10x15', true).minScale < 1);
});

test('thermal: labels come out in the order they were loaded', () => {
  const r = pack([mm(50, 50), mm(190, 125), mm(90, 90)], '10x15', true);
  assert.deepEqual(r.placed.map(p => p.sheet), [0, 1, 2]);
});

test('random mixes never overlap or leave the page', () => {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 200; k++) {
    const s = Array.from({ length: 1 + Math.floor(rnd() * 9) }, () => mm(20 + rnd() * 250, 20 + rnd() * 250));
    for (const id of Object.keys(PAPERS)) assertValid(pack(s, id, k % 2 === 0), id, s);
  }
});

test('overlapping areas are joined, separate ones kept', () => {
  const r = mergeOverlaps([{ x: 0, y: 0, w: .3, h: .3 }, { x: .6, y: .6, w: .2, h: .2 }, { x: .2, y: .2, w: .5, h: .5 }]);
  assert.equal(r.length, 1);
  assert.equal(mergeOverlaps([{ x: 0, y: 0, w: .3, h: .3 }, { x: .3, y: 0, w: .3, h: .3 }]).length, 2);
});

const VP = { // what PDF.js returns for an unrotated 595x842 page
  width: 595, height: 842, transform: [1, 0, 0, -1, 0, 842], convertToPdfPoint: (u, v) => [u, 842 - v]
};
async function sample() {
  const d = await PDFLib.PDFDocument.create();
  d.addPage([595, 842]).drawRectangle({ x: 50, y: 50, width: 100, height: 100 });
  return d.save();
}

test('compose and merge give valid PDFs with the expected pages', async () => {
  const bytes = await sample();
  const pages = [{ vp1: VP, keeps: [{ x: 0.05, y: 0.55, w: 0.9, h: 0.4 }] }];
  const r = await compose([{ bytes, pages }, { bytes, pages }], 'a4', true);
  assert.deepEqual([r.labels, r.sheets, r.minScale], [2, 1, 1]);
  const doc = await PDFLib.PDFDocument.load(r.bytes);
  assert.equal(doc.getPageCount(), 1);
  assert.ok(Math.abs(doc.getPage(0).getWidth() - 210 * MM) < 0.01);
  assert.equal((await PDFLib.PDFDocument.load(await merge([bytes, bytes]))).getPageCount(), 2);
});
