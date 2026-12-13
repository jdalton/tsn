// All the codegen paths for s += x (nullable left side, dynamic-value right side, field, dictionary key, join) go through in-place append (tsn_append in rt/tsn_fast.h):
// Aliasing (after a = s, each appends separately), branching in the middle, and taking a prefix must all match Node.
let out: string | undefined;
const keep: string[] = [];
for (let i = 0; i < 300; i++) {
  if (out === undefined) out = "start-of-the-long-string:";
  else out += "x" + i;
  if (i % 37 === 0) keep.push(out);
  const fork = out + "!";
  if (i % 50 === 0) keep.push(fork.slice(-6));
}
console.log(out!.length, keep.length, keep.map(k => k.length).join(","));

// Aliasing: two variables hold the same string and each appends to it separately.
let s = "abcdefghijklmnopqrstuvwxyz";
s += "0123456789";
let a = s;
s += "-S";
a += "-A";
console.log(s, a, s.length, a.length);

// The right side is a dynamic value.
const m = new Map<string, any>([["k", "VAL"], ["n", 42]]);
let acc = "dynamic-accumulator:";
for (let i = 0; i < 50; i++) acc += m.get(i % 2 ? "k" : "n");
console.log(acc.length, acc.slice(0, 40));
let opt: string | undefined = keep.length > 1000 ? "never" : undefined;
const kv: any = m.get("k");
for (let i = 0; i < 40; i++) opt += kv;
console.log(opt!.length, opt!.slice(0, 20));

// Field, dictionary key.
class Buf { text = ""; }
const b = new Buf();
const rec: Record<string, string> = { log: "" };
for (let i = 0; i < 100; i++) { b.text += String.fromCharCode(97 + (i % 26)); rec["log"] += i % 10; }
const snap = b.text;
b.text += "END";
console.log(b.text.length, snap.length, b.text.slice(-5), rec["log"].length, rec["log"].slice(-12));

// join (dynamic-value array), with non-ASCII mixed in.
const parts: any[] = [];
for (let i = 0; i < 100; i++) parts.push(i % 3 === 0 ? "é" + i : i);
const j = parts.join("|");
console.log(j.length, j.slice(0, 30), j.slice(-10));
let mixed = "ascii-prefix-long-enough";
for (let i = 0; i < 30; i++) mixed += i % 7 === 0 ? "😀" : "z";
console.log(mixed.length, mixed);

// In-place append of non-ASCII (tsn_append_wide): the old string's position cache is overwritten by the new content, and both the old and new string must still be readable correctly by code unit index.
// (both the fast path and the general path of charCodeAt look at the cache block's flag)
let w = "αβγδεζηθικλμνξοπρστυφχψω";
const olds: string[] = [];
let sum = 0;
for (let i = 0; i < 120; i++) {
  w += i % 5 === 0 ? "😀" + i : i % 3 === 0 ? "é" : "q";
  if (i % 9 === 0) olds.push(w);
  for (const o of olds) { const k = (i * 7) % o.length; sum += o.charCodeAt(k) + o.charCodeAt(o.length - 1 - k) + (o.codePointAt(k) ?? 0); }
  sum += w.charCodeAt(w.length - 1) + w.charCodeAt(i % w.length);
}
let w2 = olds[3];
w2 += "€tail";
console.log(sum, w.length, olds.map(o => o.length + ":" + o.charCodeAt(o.length - 2)).join(","), w2.length, w2.slice(-8), olds[3].slice(-4));
