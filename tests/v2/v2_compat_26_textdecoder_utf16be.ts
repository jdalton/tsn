// TextDecoder("utf-16be") (whatwg-url's encoding support makes one while its modules load) and the other labels of UTF-16.
export {};
for (const l of ["utf-16be", "UTF-16BE", " unicodefffe ", "utf-16", "ucs-2", "csunicode", "iso-10646-ucs-2", "unicode", "unicodefeff", "utf-16le"]) console.log(JSON.stringify(l), new TextDecoder(l).encoding);
function be(s: string, bom = false): Uint8Array {
  const out: number[] = bom ? [0xfe, 0xff] : [];
  for (let i = 0; i < s.length; i++) { const u = s.charCodeAt(i); out.push(u >> 8, u & 0xff); }
  return new Uint8Array(out);
}
const texts = ["", "a", "hello world", "日本語 server 漢字", "😀 pair 𝒳", "naïve café", "\ud800 lone", "end lone \udc00"];
for (const t of texts) {
  const d = new TextDecoder("utf-16be");
  console.log(JSON.stringify(d.decode(be(t))), JSON.stringify(d.decode(be(t, true))), JSON.stringify(new TextDecoder("utf-16be", { ignoreBOM: true }).decode(be(t, true))));
}
// odd lengths, a pair cut at the end, bytes of the little-endian order mark
console.log(JSON.stringify(new TextDecoder("utf-16be").decode(new Uint8Array([0, 0x41, 0]))), JSON.stringify(new TextDecoder("utf-16be").decode(new Uint8Array([0xd8, 0x3d]))), JSON.stringify(new TextDecoder("utf-16be").decode(new Uint8Array([0xff, 0xfe, 0, 0x41]))));
// streaming: every split point of an input with pairs and an order mark
const whole = be("a😀b漢𝒳c", true);
for (let cut = 0; cut <= whole.length; cut++) {
  const d = new TextDecoder("utf-16be");
  const a = d.decode(whole.subarray(0, cut), { stream: true }), b = d.decode(whole.subarray(cut), { stream: true }), c = d.decode();
  if (a + b + c !== "a😀b漢𝒳c") console.log("split", cut, JSON.stringify([a, b, c]));
}
const d3 = new TextDecoder("utf-16be"); let acc = "";
for (let i = 0; i < whole.length; i++) acc += d3.decode(whole.subarray(i, i + 1), { stream: true });
console.log(JSON.stringify(acc + d3.decode()));
for (const bytes of [[0xd8, 0, 0, 0x41], [0, 0x41, 0], [0xdc, 0, 0, 0x41]]) {
  try { console.log(JSON.stringify(new TextDecoder("utf-16be", { fatal: true }).decode(new Uint8Array(bytes)))); } catch (e: any) { console.log(e.name, e.code, e.message); }
}
try { new TextDecoder("utf-32be"); } catch (e: any) { console.log(e.name, e.code); }
