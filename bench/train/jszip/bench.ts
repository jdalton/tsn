// jszip: build archives from generated text and binary files (folders, comments, dates fixed, DEFLATE and STORE), generate
// them as byte arrays, load them back and read every entry, checking the contents round-trip.
import JSZipNs from "jszip";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const JSZip: any = (JSZipNs as any).default ?? JSZipNs;
const date = new Date(Date.UTC(2020, 0, 2, 3, 4, 6));
async function main() {
  let h = 179, bytes = 0, ok = 0, total = 0;
  for (let round = 0; round < 40; round++) {
    const zip = new JSZip(), want: Record<string, string> = {};
    for (let i = 0; i < 24; i++) { const dir = rnd(3) ? words[rnd(6)] + "/" + (rnd(2) ? words[rnd(4)] + "/" : "") : "", name = dir + word() + i + (i % 4 == 0 ? ".bin" : ".txt");
      if (i % 4 == 0) { const u = new Uint8Array(500 + rnd(6000)); for (let k = 0; k < u.length; k++) u[k] = k % 7 == 0 ? rnd(256) : k & 31; zip.file(name, u, { date, createFolders: false, binary: true, compression: i % 8 == 0 ? "STORE" : "DEFLATE" }); want[name] = "b" + u.length + ":" + u[7] + u[u.length - 1]; }
      else { let t = ""; const n = 50 + rnd(700); for (let k = 0; k < n; k++) t += word() + (k % 11 == 0 ? " é日本\n" : " "); zip.file(name, t, { date, createFolders: false, comment: i % 5 == 0 ? word() : undefined, compressionOptions: { level: 1 + i % 9 } }); want[name] = t; } }
    zip.file("empty/" + word() + "/", null, { dir: true, date, createFolders: false }); zip.file("removed.txt", "x", { date }); zip.remove("removed.txt");
    const out: Uint8Array = await zip.generateAsync({ type: "uint8array", compression: "DEFLATE", compressionOptions: { level: 6 }, comment: "round " + round, platform: "UNIX" });
    bytes += out.length; let s = 0; for (let i = 0; i < out.length; i += 3) s = (Math.imul(s, 31) + out[i]) | 0; h = hash(h, out.length + ":" + s);
    const back = await JSZip.loadAsync(out, { checkCRC32: true }); const names: string[] = []; back.forEach((p: string, f: any) => { if (!f.dir) names.push(p); }); names.sort();
    for (const n of names) { total++; const f = back.file(n); if (n.endsWith(".bin")) { const u: Uint8Array = await f.async("uint8array"); if ("b" + u.length + ":" + u[7] + u[u.length - 1] === want[n]) ok++; } else { const t: string = await f.async("string"); if (t === want[n]) ok++; h = hash(h, n + ":" + t.length + ":" + f.comment); } }
    h = hash(h, back.comment + ":" + back.folder(/empty/).length + ":" + back.file(/\.txt$/).length + ":" + (await zip.generateAsync({ type: "base64", compression: "STORE" })).length);
  }
  console.log("bytes", bytes, "ok", ok, "of", total, "hash", h);
}
main();
