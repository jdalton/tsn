export {};
// a scanner returning token records over a code-unit array (the jsonc-parser kind of workload)
type Tok = { kind: number; start: number; end: number; value: number };
function scan(src: number[], pos: number): Tok {
  let i = pos;
  while (i < src.length && src[i] === 32) i++;
  if (i >= src.length) return { kind: 0, start: i, end: i, value: 0 };
  const c = src[i];
  if (c >= 48 && c <= 57) {
    let v = 0;
    const s = i;
    while (i < src.length && src[i] >= 48 && src[i] <= 57) {
      v = v * 10 + (src[i] - 48);
      i++;
    }
    return { kind: 1, start: s, end: i, value: v };
  }
  return { kind: 2, start: i, end: i + 1, value: c };
}
const src: number[] = [];
const digits: number[] = [];
for (let k = 0; k < 200000; k++) {
  let n = (k * 7919) % 100000;
  digits.length = 0;
  do {
    digits.push(48 + (n % 10));
    n = (n - (n % 10)) / 10;
  } while (n > 0);
  for (let d = digits.length - 1; d >= 0; d--) src.push(digits[d]);
  src.push(32);
  src.push(44);
  src.push(32);
}
let sum = 0;
let count = 0;
for (let r = 0; r < 12; r++) {
  let pos = 0;
  while (true) {
    const t = scan(src, pos);
    if (t.kind === 0) break;
    count++;
    if (t.kind === 1) sum += t.value;
    else sum += t.kind;
    pos = t.end;
  }
}
console.log("tokens", sum, count);
