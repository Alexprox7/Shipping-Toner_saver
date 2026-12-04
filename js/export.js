/*
 * Lossless export: the original PDF is kept as-is (vector text, barcodes,
 * embedded images at their native resolution) and white shapes are appended
 * to the page content:
 *   - opaque white over everything that must not be printed;
 *   - translucent white ("ink level") over what is printed, so black becomes
 *     grey and uses less toner. Areas listed in `protect` (barcodes / QR codes
 *     in Smart mode) are left at full strength.
 * No re-rendering, no rasterisation, no compression of the original content.
 */
(function (global) {
  'use strict';

  const clamp01 = v => Math.min(1, Math.max(0, v));

  /**
   * Disjoint rectangles (normalised 0..1) covering union(A) minus union(B).
   */
  function rectDiff(A, B) {
    if (!A.length) return [];
    const all = A.concat(B);
    const xs = [...new Set([...all.flatMap(k => [k.x, k.x + k.w])].map(clamp01))].sort((a, b) => a - b);
    const ys = [...new Set([...all.flatMap(k => [k.y, k.y + k.h])].map(clamp01))].sort((a, b) => a - b);
    const inAny = (list, cx, cy) => list.some(k => cx > k.x && cx < k.x + k.w && cy > k.y && cy < k.y + k.h);
    // horizontal runs per band, then merge identical runs of consecutive bands
    const rects = [];
    let open = new Map();
    for (let j = 0; j + 1 < ys.length; j++) {
      const y0 = ys[j], y1 = ys[j + 1];
      if (y1 - y0 <= 0) continue;
      const cy = (y0 + y1) / 2;
      const runs = [];
      let s = null;
      for (let i = 0; i + 1 < xs.length; i++) {
        const cx = (xs[i] + xs[i + 1]) / 2;
        const on = inAny(A, cx, cy) && !inAny(B, cx, cy);
        if (on && s === null) s = xs[i];
        if (!on && s !== null) { runs.push([s, xs[i]]); s = null; }
      }
      if (s !== null) runs.push([s, xs[xs.length - 1]]);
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

  const PAGE = { x: 0, y: 0, w: 1, h: 1 };

  /** Rectangles covering the page minus the union of `keeps` (none if no keeps). */
  function complement(keeps) {
    return keeps.length ? rectDiff([PAGE], keeps) : [];
  }

  /** Printed areas that get the ink-level veil. */
  function lightenRects(keeps, protect) {
    return rectDiff(keeps.length ? keeps : [PAGE], protect || []);
  }

  /**
   * @param {Uint8Array} bytes   original PDF bytes
   * @param {Array} pages        [{include, keeps:[], whites:[], vp1}] where vp1 is a PDF.js viewport at scale 1
   * @param {{level:number, protect:function(number):Array}} [ink]
   *        level 0..1 (1 = unchanged, 0 = blank); protect(pageIndex) returns areas kept at full ink
   * @returns {Promise<Uint8Array>}
   */
  async function buildPdf(bytes, pages, ink) {
    const { PDFDocument, rgb } = global.PDFLib;
    const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
    const pdfPages = doc.getPages();
    const white = rgb(1, 1, 1);
    const BLEED = 0.3; // pt, avoids hairline seams between adjacent opaque rectangles
    const level = ink ? clamp01(ink.level) : 1;

    pages.forEach((p, idx) => {
      if (!p.include) return;
      const page = pdfPages[idx];
      const vp = p.vp1;
      const toPdf = r => {
        const [ax, ay] = vp.convertToPdfPoint(r.x * vp.width, r.y * vp.height);
        const [bx, by] = vp.convertToPdfPoint((r.x + r.w) * vp.width, (r.y + r.h) * vp.height);
        return { x0: Math.min(ax, bx), y0: Math.min(ay, by), x1: Math.max(ax, bx), y1: Math.max(ay, by) };
      };

      const protect = ink && ink.protect ? ink.protect(idx) : [];
      // 1. ink level: one translucent path (a single fill, so no double-veiled seams)
      if (level < 1) {
        const veil = lightenRects(p.keeps, protect);
        if (veil.length) {
          // drawSvgPath flips Y (SVG is y-down): write -y to land on PDF user-space y
          const d = veil.map(toPdf).map(b =>
            `M${b.x0} ${-b.y0}L${b.x1} ${-b.y0}L${b.x1} ${-b.y1}L${b.x0} ${-b.y1}Z`).join('');
          page.drawSvgPath(d, { x: 0, y: 0, color: white, opacity: 1 - level, borderWidth: 0 });
        }
      }

      // 2. opaque white over hidden areas and explicit white zones
      const rects = complement(p.keeps).concat(p.whites);
      for (const r of rects) {
        const b = toPdf(r);
        page.drawRectangle({ x: b.x0 - BLEED, y: b.y0 - BLEED, width: b.x1 - b.x0 + 2 * BLEED, height: b.y1 - b.y0 + 2 * BLEED, color: white, opacity: 1, borderWidth: 0 });
      }
      // Annotations (links, form widgets) are drawn above page content:
      // drop the ones that fall entirely inside whitened areas.
      dropCoveredAnnots(page, level <= 0 && !protect.length ? [PAGE] : rects, vp);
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

  global.LabelExport = { buildPdf, complement, rectDiff, lightenRects };
})(window);
