// replace's match positions and result first go into a small buffer on the stack (TsnReRepl.so / TsnReBuf.sm in rt/tsn_regex.h), and move to the heap when they no longer fit:
// the match count, group count, and result length all cross that line, and the result must match Node.
const short = "a-b-c";
console.log(short.replace(/-/g, "+"), short.replace(/(-)/g, "[$1]"), short.replace(/x/g, "y") === short);
for (const n of [5, 11, 12, 13, 23, 24, 25, 47, 48, 49, 100, 1000]) {
  const s = "ab-".repeat(n);
  const r1 = s.replace(/-/g, "+");
  const r2 = s.replace(/(a)(b)-/g, "$2$1=");
  const r3 = s.replace(/(a)(b)(-)/g, (m: string, x: string, y: string, z: string) => y + x + z + z);
  const r4 = s.replace(/b/g, "0123456789");
  const r5 = s.replaceAll(/(?:)/g, "_");
  console.log(n, r1.length, r1.slice(-6), r2.length, r2.slice(0, 9), r3.length, r3.slice(-8), r4.length, r4.slice(-14), r5.length, r5.slice(0, 7));
}
// Non-ASCII, and a result that starts in the small buffer and then grows.
const w = "é😀-".repeat(90);
console.log(w.replace(/😀/g, "<emoji>").length, w.replace(/-/g, "").length, w.replace(/é/g, "e").slice(0, 12));
