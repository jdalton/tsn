// String builders: nested builders must not slow each other down (each appended-to variable has its own record of its buffer),
// and in-place appends must stay invisible to every string value held elsewhere.

// 1. An outer builder and a fresh inner builder per iteration. With one shared table of buffers, the inner buffers kept evicting
//    the outer one, which was then copied whole (quadratic; this used several GB).
function nested(n: number): string {
  let out = "";
  for (let i = 0; i < n; i++) {
    let inner = "";
    for (let j = 0; j < 4; j++) inner += "<b>" + j + "</b>";
    out += "<p>" + inner + "</p>\n";
  }
  return out;
}
const big = nested(1000000);
console.log("nested", big.length, big.charCodeAt(big.length - 2), big.slice(0, 40));

// 2. Snapshots taken while appending stay unchanged; going back to an older value and appending must not overwrite a newer one.
function snaps(): string {
  let s = "0123456789abcdef";
  const keep: string[] = [];
  for (let i = 0; i < 30; i++) {
    s += "<" + i + ">";
    if (i % 5 === 0) keep.push(s);
  }
  const t = s;
  s = keep[2];
  s += "XYZ";                // appended after an older value: must not overwrite t's bytes
  const u = s;
  s = t;
  s += "tail";               // must not overwrite u's bytes, wherever u was put
  return [keep.map(k => k.length).join(","), t.slice(-12), u.slice(-12), s.slice(-12), keep[2].slice(-6)].join(" | ");
}
console.log("snaps", snaps());

// 3. An accumulator passed through a helper: the buffer travels with the string (taken over by the helper's builder, handed back on return).
function add(acc: string, x: number): string {
  acc += "[" + x + "]";
  return acc;
}
let acc = "start-of-the-accumulator:";
for (let i = 0; i < 200000; i++) acc = add(acc, i % 10);
console.log("acc", acc.length, acc.slice(-9));
const accOld = acc;
acc = add(acc, 7);
const accFork = add(accOld, 8);   // appends after an older value of acc: must copy, not overwrite "[7]"
console.log("fork", acc.slice(-6), accFork.slice(-6), accOld.slice(-6));

// 4. A module-level variable appended at top level and inside a function.
let log = "";
function note(x: string) { log += x + ";"; }
for (let i = 0; i < 1000; i++) { note("n" + i); log += "|"; }
console.log("log", log.length, log.slice(0, 20), log.slice(-10));

// 5. Non-ASCII content, and a lone surrogate pair split across appends (must combine into one character).
function wide(): string {
  let s = "héllo wörld, ";
  for (let i = 0; i < 50; i++) s += i % 3 === 0 ? "€" : i % 3 === 1 ? "x" : "ü";
  const hi = "\uD83D", lo = "\uDE00";
  s += hi;
  const mid = s;
  s += lo;
  return s.length + " " + s.charCodeAt(s.length - 2) + " " + s.codePointAt(s.length - 2) + " " + mid.length + " " + mid.charCodeAt(mid.length - 1);
}
console.log("wide", wide());

// 6. A template literal appended piece by piece; when a piece throws, the variable is unchanged.
function boom(i: number): string { if (i === 3) throw new Error("boom " + i); return "ok" + i; }
let tl = "template-start:";
for (let i = 0; i < 5; i++) {
  try { tl += `<${i}|${boom(i)}|${tl.length}>`; } catch (e) { tl += "!"; }
}
console.log("tmpl", tl);
