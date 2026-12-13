// JSON.parse's fast paths (rt/tsn2_json.h): strings of a one-byte text without escapes are taken as they are, numerals of
// at most 15 significant digits with a power of ten up to 22 are one exact multiplication / division (Clinger), everything
// else goes the general way. Results and error messages as Node's.
const out: string[] = [];
let seed = 12345;
const rnd = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
const digits = (n: number) => { let s = ""; for (let i = 0; i < n; i++) s += String(rnd(10)); return s; };
let h = 0;
const mix = (s: string) => { for (let k = 0; k < s.length; k++) h = (h * 31 + s.charCodeAt(k)) % 1000000007; };
for (let i = 0; i < 20000; i++) {
  let s = rnd(4) === 0 ? "-" : "";
  const ip = digits(1 + rnd(18)).replace(/^0+(?=\d)/, "");
  s += ip;
  if (rnd(2)) s += "." + digits(1 + rnd(20));
  if (rnd(3) === 0) s += (rnd(2) ? "e" : "E") + ["", "+", "-"][rnd(3)] + String(rnd(30) + (rnd(10) === 0 ? 300 : 0));
  const v = JSON.parse(s) as number;
  mix(String(v)); mix(Object.is(v, -0) ? "m0" : "");
  if (i < 30) out.push(`${s} -> ${v}`);
}
out.push(`numbers ${h}`);
for (const s of ["0", "-0", "-0.0", "0e5", "-0e-5", "1e22", "1e23", "9007199254740993", "123456789012345", "1234567890123456",
  "0.1", "0.3", "1.7976931348623157e308", "5e-324", "2.2250738585072014e-308", "100000000000000000000000", "1e-22", "1e-23",
  "123.456e-10", "999999999999999e22", "0.000000000000000000000000001", "4.35", "1.15", "8.41e21", "3.0e-5"]) {
  const v = JSON.parse(s); out.push(`${s} -> ${Object.is(v, -0) ? "-0" : v}`);
}
for (const s of ['""', '"a"', '"ab"', '"é"', '"中文"', '"a\\nb"', '"\\u00e9x"', '"\\"q\\""', '"tab\\tx"', '"' + "x".repeat(300) + '"']) {
  const v = JSON.parse(s) as string; out.push(`${JSON.stringify(s).slice(0, 40)} -> ${v.length} ${JSON.stringify(v).slice(0, 30)}`);
}
const obj = JSON.parse('{"k1":"v","k2":["x","yy",""],"k1 ":{"é":"ü","n":-12.5e1}}');
out.push(JSON.stringify(obj) + " " + Object.keys(obj).join("|"));
for (const s of ['"abc', '"a\u0001b"', '"a\\x"', "-", "1.", "1e", "01", "[1,]", '{"a":1,}', '"\\u12"', "1e+", "-a", '"ok" x']) {
  try { JSON.parse(s); out.push(`${JSON.stringify(s)} parsed`); } catch (e) { out.push(`${JSON.stringify(s)} ${(e as Error).name}: ${(e as Error).message}`); }
}
// a two-byte text: strings go the general way
const wide = JSON.parse('{"名":"值","a":"plain","n":3.25}') as { [k: string]: unknown };
out.push(`${wide["名"]} ${wide.a} ${wide.n}`);
// RegExp.test without g / y reads lastIndex but starts at 0
const re = /b+/;
re.lastIndex = 5;
out.push(`${re.test("abbb")} ${re.lastIndex}`);
const re2 = /b+/;
(re2 as any).lastIndex = { valueOf() { out.push("valueOf"); return 2; } };
out.push(`${re2.test("abbb")}`);
const g = /b+/g;
g.lastIndex = 3;
out.push(`${g.test("abbb")} ${g.lastIndex} ${g.test("abbb")} ${g.lastIndex}`);
console.log(out.join("\n"));
