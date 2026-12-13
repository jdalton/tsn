// for-of / spread / destructuring over strings: one-byte, two-byte with surrogate pairs and lone surrogates, ropes, slices
const cases = ["", "a", "hello world", "x".repeat(300) + "yz", "héllo", "😀a😀", "a\uD800b", "\uDC00", "ab" + "cd".repeat(50), "abcdefgh".slice(2, 6)];
const rope = cases[3] + cases[5];
cases.push(rope, rope.slice(290));
const out: string[] = [];
for (const s of cases) {
  let n = 0, h = 0;
  for (const ch of s) { n++; h = (h * 33 + ch.codePointAt(0)!) | 0; }
  const [a, b, ...rest] = s;
  out.push(`${n}:${h}:${a ?? "-"}${b ?? "-"}:${rest.length}:${[...s].length}`);
}
console.log(out.join(" "));
const it = "abc"[Symbol.iterator]();
console.log(it.next().value, [...it].join(","), it.next().done);
