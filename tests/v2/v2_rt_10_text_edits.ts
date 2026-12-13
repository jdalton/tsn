export {};
// parts of concatenations that were not read yet: edits from the end to the start, nested parts, wide units, deep ones
let seed = 7;
const rnd = (n: number): number => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
const line = (i: number): string => "line " + i + ": some text here, and some more of it; é ü\n";
let doc = "";
for (let i = 0; i < 60; i++) doc += line(i);
const flat = doc.split("").join("");
type Edit = { at: number; len: number; text: string };
const edits: Edit[] = [];
for (let at = 10; at < flat.length - 40; at += 20 + rnd(40)) edits.push({ at, len: rnd(8), text: ["", "x", "\t\t", "→", "longer replacement text"][rnd(5)] });
function apply(t: string, es: Edit[]): string {
  for (let i = es.length - 1; i >= 0; i--) t = t.substring(0, es[i].at) + es[i].text + t.substring(es[i].at + es[i].len);
  return t;
}
function slow(t: string, es: Edit[]): string {
  const out: string[] = [];
  let p = 0;
  for (const e of es) { for (; p < e.at; p++) out.push(t[p]); out.push(e.text); p += e.len; }
  for (; p < t.length; p++) out.push(t[p]);
  return out.join("");
}
const r1 = apply(doc, edits), r2 = slow(flat, edits);
console.log(r1 === r2, r1.length, r1.indexOf("→"), doc === flat);
// parts of every kind of an unread concatenation
let ok = 0, bad = 0;
for (let k = 0; k < 400; k++) {
  let a = "", want: string[] = [];
  for (let j = 0; j < 12; j++) {
    const p = (j % 5 === 4 ? "§→" : "abcdefghij").repeat(1 + rnd(40));
    if (rnd(2)) a = a + p; else a = p + a;
  }
  const f = (a + "!").slice(0, -1).split("").join("");
  const x = rnd(f.length + 1), y = rnd(f.length + 1);
  const b = a + "tail".repeat(rnd(60));
  const g = f + b.slice(f.length);
  for (const [s, t] of [[a, f], [b, g]]) {
    if (s.substring(x, y) === t.substring(x, y) && s.slice(x) === t.slice(x) && s.slice(-x, -y) === t.slice(-x, -y) && s.substr(x, 30) === t.substr(x, 30)) ok++; else bad++;
  }
}
console.log(ok, bad);
// a one-byte part of a wide concatenation equals a one-byte string
const w = "a".repeat(700) + "→".repeat(700);
console.log(w.slice(0, 700) === "a".repeat(700), w.slice(100, 701) === "a".repeat(600) + "→", new Map([["a".repeat(600), 1]]).get((w + w).slice(0, 600)));
// deep
let deep = "";
for (let i = 0; i < 3000; i++) deep += "<" + i + ">";
console.log(deep.slice(5, 25), deep.slice(-12), deep.length);
let rest = "0123456789".repeat(100) + "tail".repeat(100), n = 0;
while (rest.length > 5) { n += rest.charCodeAt(0); rest = rest.slice(7) + (rest.length % 3 === 0 ? "z" : ""); }
console.log(n, rest);
