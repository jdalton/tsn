// A closure capturing a const declared later (mutually recursive parsers are often written this way)
function outer(): number {
  const a = (): number => b() + 1;
  const b = (): number => 41;
  return a();
}
console.log(outer());
function parser(src: string): number {
  let pos = 0;
  const parseAny = (): number => (src[pos] === "[" ? parseArr() : parseNum());
  const parseNum = (): number => { let n = 0; while (pos < src.length && src[pos] >= "0" && src[pos] <= "9") { n = n * 10 + Number(src[pos]); pos++; } return n; };
  const parseArr = (): number => { pos++; let s = 0; while (src[pos] !== "]") { s += parseAny(); if (src[pos] === ",") pos++; } pos++; return s; };
  return parseAny();
}
console.log(parser("[1,[2,3],40]"), parser("7"));
