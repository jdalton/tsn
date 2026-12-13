// Dynamic (any) values in numeric positions (w-cjs triage, "generated C does not compile"): Number.parseInt of a dynamic value
// (dot-prop), a dynamic value in + / - / * / division with a number (json5, color-convert), Math.log10 / Math.floor of a dynamic
// value (pretty-bytes), slice with dynamic bounds on a dynamic receiver (grapheme-splitter, fast-querystring, picomatch).
function parse(segment: any): number {
  return Number.parseInt(segment, 10);
}
console.log(parse("42"), parse("0x10"), parse(7.9), Number.parseFloat(("3.5e1" as any)));
function arith(a: any, b: number) {
  return [a + b, b + a, a - b, a * b, a / b, b / a, a % b, -a, a ** 2];
}
console.log(arith(6, 3).join(","), arith("6", 3).join(","), String(arith(undefined, 2)), arith(true, 1).join(","));
function logs(n: any) {
  return [Math.log10(n), Math.floor(n / 3), Math.min(n, 2), Math.abs(n), Math.round(n)];
}
console.log(logs(1000).join(","), logs("100").join(","), logs(-7.5).join(","));
function sl(s: any, a: any, b: any) {
  return s.slice(a, b);
}
console.log(sl("abcdef", 1, 3), sl([1, 2, 3, 4], 1, undefined).join(","), sl("abcdef", "2", "4"), sl("xyz", -2, undefined));
// compound assignment on untyped values (color-convert `x /= 95.047`, json5 `column += c.length`)
function ca(x: any, c: any) {
  x /= 4;
  x += 3;
  x -= 1;
  x *= 2;
  x %= 7;
  let col: any = 0;
  col += c.length;
  let s: any = "a";
  s += 1;
  s += c.length;
  return [x, col, s];
}
console.log(ca(10, "abc").join(","), ca("6", [1, 2]).join(","), Math.log10(`1${"00"}` as any), Math.sqrt("16" as any));
