// Tests codePointAt: the start of a surrogate pair gives the whole code point, landing on the second half gives the low surrogate, and out of bounds is undefined.
const s = "a😀中𝒳z";
for (let i = 0; i <= s.length; i++) {
  const cp = s.codePointAt(i);
  if (cp === undefined) console.log(i, "undefined");
  else console.log(i, cp, cp.toString(16));
}
console.log(s.codePointAt(-1) === undefined, s.codePointAt(100) === undefined);
console.log(s.codePointAt(1.5), s.codePointAt(NaN), s.codePointAt(-0.3));
const lone = "\uD83Dx\uDE00";
console.log(lone.codePointAt(0), lone.codePointAt(1), lone.codePointAt(2), lone.length);
let total = 0;
let count = 0;
for (let i = 0; i < s.length; i++) {
  const cp = s.codePointAt(i) ?? 0;
  total += cp;
  if (cp > 0xffff) {
    count++;
    i++;
  }
}
console.log(total, count);
const flags = "🇯🇵🇫🇷";
const cps: number[] = [];
for (let i = 0; i < flags.length; i += 2) cps.push(flags.codePointAt(i) ?? -1);
console.log(cps.join(","), flags.length);
