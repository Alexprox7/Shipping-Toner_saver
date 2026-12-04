/*
 * Lossless export: the original PDF is kept as-is (vector text, barcodes,
 * embedded images at their native resolution) and opaque white rectangles are
 * appended to the page content over everything that must not be printed.
 * No re-rendering, no rasterisation, no compression of the original content.
 */
(function (global) {
  'use strict';

  /**
   * Rectangles (normalised 0..1) covering the page minus the union of `keeps`.
   * If there are no keep areas nothing is covered.
   */
  function complement(keeps) {
    if (!keeps.length) return [];
    const xs = [...new Set([0, 1, ...keeps.flatMap(k => [k.x, k.x + k.w])].map(v => Math.min(1, Math.max(0, v))))].sort((a, b) => a - b);
    const ys = [...new Set([0, 1, ...keeps.flatMap(k => [k.y, k.y + k.h])].map(v => Math.min(1, Math.max(0, v))))].sort((a, b) => a - b);
    const inside = (cx, cy) => keeps.some(k => cx > k.x && cx < k.x + k.w && cy > k.y && cy < k.y + k.h);
    // horizontal runs per band, then merge identical runs of consecutive bands
    const rects = [];
    let open = new Map();
    for (let j = 0; j + 1 < ys.length; j++) {
      const y0 = ys[j], y1 = ys[j + 1];
      if (y1 - y0 <= 0) continue;
      const runs = [];
      let s = null;
      for (let i = 0; i + 1 < xs.length; i++) {
        const free = !inside((xs[i] + xs[i + 1]) / 2, (y0 + y1) / 2);
        if (free && s === null) s = xs[i];
        if (!free && s !== null) { runs.push([s, xs[i]]); s = null; }
      }
      if (s !== null) runs.push([s, 1]);
      const next = new Map();
      for (const [a, b] of runs) {
        const key = a + ':' + b;
        const r = open.get(key);
        if (r) { r.h = y1 - r.y; next.set(key, r); open.delete(key); }
        else { const nr = { x: a, y: y0, w: b - a, h: y1 - y0 }; rects.push(nr); next.set(key, nr); }
      }
      open = next;
    }
    return rects;
  }

  /**
   * @param {Uint8Array} bytes   original PDF bytes
   * @param {Array} pages        [{include, keeps:[], whites:[], vp1}] where vp1 is a PDF.js viewport at scale 1
   * @returns {Promise<Uint8Array>}
   */
  async function buildPdf(bytes, pages) {
    const { PDFDocument, rgb } = global.PDFLib;
    const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
    const pdfPages = doc.getPages();
    const white = rgb(1, 1, 1);
    const BLEED = 0.3; // pt, avoids hairline seams between adjacent rectangles

    pages.forEach((p, idx) => {
      if (!p.include) return;
      const page = pdfPages[idx];
      const vp = p.vp1;
      const rects = complement(p.keeps).concat(p.whites);
      for (const r of rects) {
        // normalised display coords -> PDF user space (handles /Rotate and MediaBox offsets)
        const [ax, ay] = vp.convertToPdfPoint(r.x * vp.width, r.y * vp.height);
        const [bx, by] = vp.convertToPdfPoint((r.x + r.w) * vp.width, (r.y + r.h) * vp.height);
        const x = Math.min(ax, bx) - BLEED, y = Math.min(ay, by) - BLEED;
        page.drawRectangle({ x, y, width: Math.abs(bx - ax) + 2 * BLEED, height: Math.abs(by - ay) + 2 * BLEED, color: white, opacity: 1, borderWidth: 0 });
      }
      // Annotations (links, form widgets) are drawn above page content:
      // drop the ones that fall entirely inside whitened areas.
      dropCoveredAnnots(page, rects, vp);
    });

    for (let i = pages.length - 1; i >= 0; i--) if (!pages[i].include) doc.removePage(i);
    return doc.save({ useObjectStreams: false });
  }

  function dropCoveredAnnots(page, rects, vp) {
    const { PDFName, PDFArray } = global.PDFLib;
    const annots = page.node.lookupMaybe(PDFName.of('Annots'), PDFArray);
    if (!annots || !rects.length) return;
    const covered = [];
    for (let i = 0; i < annots.size(); i++) {
      const a = annots.lookup(i);
      const R = a && a.lookupMaybe && a.lookupMaybe(PDFName.of('Rect'), PDFArray);
      if (!R) continue;
      const n = R.asArray().map(v => v.asNumber ? v.asNumber() : 0);
      const [p0x, p0y] = vp.convertToViewportPoint(n[0], n[1]);
      const [p1x, p1y] = vp.convertToViewportPoint(n[2], n[3]);
      const b = { x0: Math.min(p0x, p1x) / vp.width, y0: Math.min(p0y, p1y) / vp.height, x1: Math.max(p0x, p1x) / vp.width, y1: Math.max(p0y, p1y) / vp.height };
      const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
      if (rects.some(r => cx >= r.x && cx <= r.x + r.w && cy >= r.y && cy <= r.y + r.h)) covered.push(i);
    }
    for (let k = covered.length - 1; k >= 0; k--) annots.remove(covered[k]);
  }

  global.LabelExport = { buildPdf, complement };
})(window);
