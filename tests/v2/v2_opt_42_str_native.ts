export {};
// Round 5 (w173): String.prototype methods called directly as the runtime's native on a proven string (IPred::StrNative),
// and .length inline (IPred::StrLen): argument conversions, missing arguments, (a Symbol argument: docs/bugs.md OPEN, uncaught in every mode).
const t = "The quick brown fox jumps over the lazy dog";
const args: (number | string | boolean | undefined | null)[] = [3, -5, "4", true, undefined, null, NaN, 1e9, "o"];
for (let i = 0; i < args.length; i++) {
  const a = args[i] as number;
  const b = args[i] as unknown as string;
  console.log(
    String(args[i]),
    t.slice(a), t.slice(a, 10), t.substring(a, 4), t.indexOf(b), t.indexOf("o", a), t.lastIndexOf(b), t.lastIndexOf("o", a),
    t.includes(b), t.startsWith(b), t.endsWith(b, a), t.charAt(a), t.length,
  );
}
console.log(t.toUpperCase(), t.toLowerCase(), ("  " + t + " \n").trim().length, t.slice().length, t.indexOf("x"), t.charAt(0));
let h = 0;
let s = "";
for (let i = 0; i < 2000; i++) {
  s = s + String.fromCharCode(97 + (i % 26));
  h = (h + s.indexOf("xyz") + s.slice(i - 3).length + s.length) % 1000003;
}
console.log(h);
