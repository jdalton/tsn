// pdf-lib: create documents with generated pages (standard fonts, wrapped text, rectangles, lines, ellipses, SVG paths,
// metadata fixed), save them with and without object streams, load them back, copy pages between documents and re-save.
import { PDFDocument, StandardFonts, rgb, degrees, PageSizes, LineCapStyle, grayscale } from "pdf-lib";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const date = new Date(Date.UTC(2021, 5, 6, 7, 8, 9));
async function build(round: number): Promise<PDFDocument> {
  const doc = await PDFDocument.create(); doc.setTitle("Report " + round); doc.setAuthor(word()); doc.setSubject(word() + " " + word()); doc.setKeywords([word(), word()]); doc.setProducer("bench"); doc.setCreator("bench"); doc.setCreationDate(date); doc.setModificationDate(date);
  const fonts = [await doc.embedFont(StandardFonts.Helvetica), await doc.embedFont(StandardFonts.TimesRomanBold), await doc.embedFont(StandardFonts.Courier)];
  for (let p = 0; p < 6; p++) { const page = doc.addPage(p % 2 ? PageSizes.A4 : [500, 700]); const { width, height } = page.getSize(); let y = height - 50;
    page.drawText("Page " + (p + 1) + " of " + word(), { x: 40, y, size: 22, font: fonts[1], color: rgb(0.1, 0.2, rnd(10) / 10) }); y -= 30;
    for (let k = 0; k < 9; k++) { let t = ""; const n = 20 + rnd(40); for (let i = 0; i < n; i++) t += word() + " "; const f = fonts[k % 3], size = 9 + k % 4; page.drawText(t, { x: 40, y, size, font: f, maxWidth: width - 80, lineHeight: size + 3, color: grayscale(k / 20), rotate: k == 8 ? degrees(2) : undefined }); y -= (size + 3) * Math.ceil(f.widthOfTextAtSize(t, size) / (width - 80)) + 6; if (y < 150) break; }
    for (let k = 0; k < 12; k++) { page.drawRectangle({ x: 40 + k * 30, y: 60, width: 22, height: 10 + rnd(70), color: rgb(k / 12, 0.4, 0.6), borderColor: rgb(0, 0, 0), borderWidth: 0.5, opacity: 0.8 }); page.drawLine({ start: { x: 40 + k * 30, y: 50 }, end: { x: 62 + k * 30, y: 40 + rnd(10) }, thickness: 1, lineCap: LineCapStyle.Round, dashArray: k % 2 ? [3, 2] : undefined }); }
    page.drawEllipse({ x: width - 80, y: 90, xScale: 30, yScale: 18 + rnd(10), borderWidth: 2, borderColor: rgb(1, 0, 0), rotate: degrees(rnd(90)) }); page.drawSvgPath("M 0,0 L 40,0 Q 60,20 40,40 C 30,60 10,60 0,40 Z", { x: width - 120, y: 200, scale: 0.8 + p / 10, color: rgb(0.2, 0.7, 0.3) }); page.drawCircle({ x: 60 + rnd(100), y: 140, size: 6 }); if (p == 3) page.setRotation(degrees(90)); }
  return doc;
}
async function main() {
  let h = 180, bytes = 0, pages = 0;
  const sum = (u: Uint8Array) => { let s = 0; for (let i = 0; i < u.length; i += 5) s = (Math.imul(s, 31) + u[i]) | 0; return s; };
  for (let round = 0; round < 12; round++) {
    const doc = await build(round), a = await doc.save({ useObjectStreams: true }), b = await doc.save({ useObjectStreams: false, addDefaultPage: false });
    const back = await PDFDocument.load(b, { updateMetadata: false }), other = await PDFDocument.load(a, { updateMetadata: false }), copied = await back.copyPages(other, [0, 2, 4]); for (const c of copied) back.insertPage(1, c); back.removePage(0); back.getPage(0).setSize(300, 400); back.getPage(1).translateContent(10, 10);
    const f = await back.embedFont(StandardFonts.HelveticaOblique); back.getPages().forEach((pg, i) => pg.drawText(String(i + 1), { x: 10, y: 10, size: 8, font: f }));
    const c = await back.save(); pages += back.getPageCount(); bytes += a.length + b.length + c.length;
    h = hash(h, a.length + ":" + b.length + ":" + c.length + ":" + sum(b) + ":" + back.getTitle() + ":" + back.getPage(2).getWidth() + ":" + other.getPageIndices().length + ":" + back.getAuthor() + ":" + (await back.saveAsBase64()).length);
  }
  console.log("bytes", bytes, "pages", pages, "hash", h);
}
main();
