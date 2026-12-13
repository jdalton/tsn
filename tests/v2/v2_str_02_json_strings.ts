// JSON.parse string values (w-v2str): one- and two-byte sources, runs between escapes copied at once, narrow results from
// two-byte sources, errors inside strings (positions), random strings round-tripped through JSON.stringify.
let seed = 99;
const rnd = (n: number): number => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
const show = (v: unknown): string => JSON.stringify(v);
const srcs = [
  '"plain"', '"a\\"b"', '"\\n\\t\\\\x"', '"日本"', '"日\\n本"', '"x\\u65e5y"', '"\\ud83d\\ude00"', '"é\\"é"', '"ÿ"', '"ab\\u0100"',
  '{"k":"日本語","v":"ascii \\"q\\" after"}', '["", "\\"", "日"]', '"' + "日".repeat(40) + '\\"' + "x".repeat(40) + '"',
];
for (const s of srcs) { const v = JSON.parse(s); console.log(show(v), typeof v === "string" ? v.length : ""); }
const bad = ['"abc', '"日本', '"a\\q"', '"日\\q"', '"a\nb"', '"日\nb"', '"\\u12"', '"日\\u12x"', '{"日":1,}', '"' + "日".repeat(30) + '\\x"'];
for (const s of bad) { try { JSON.parse(s); console.log("ok?", s); } catch (e) { console.log((e as Error).message); } }
const pool = ["a", "Z", "\"", "\\", "\n", "\t", "\u0001", "é", "ÿ", "Ā", "日", "😀", "\ud800", "\udc00", " ", "/"];
let acc = 0;
for (let it = 0; it < 400; it++) {
  let t = ""; const n = rnd(80);
  for (let i = 0; i < n; i++) t += rnd(3) ? pool[rnd(pool.length)] : "abcdefgh".slice(0, rnd(8));
  const j = JSON.stringify({ t, a: [t, t.slice(1)], s: (t + t + t).substring(2, 70) });
  for (let i = 0; i < j.length; i++) acc = (acc * 31 + j.charCodeAt(i)) % 1000000007;
  const back = JSON.parse(j) as { t: string; a: string[] };
  if (back.t !== t || back.a[0] !== t || back.a[1] !== t.slice(1)) console.log("MISMATCH", it, show(t));
  for (let i = 0; i < back.t.length; i++) acc = (acc * 31 + back.t.charCodeAt(i)) % 1000000007;
}
console.log("roundtrip", acc);
console.log(JSON.stringify(["\ud800x", "a\udc00", "\ud83d\ude00", "\u0000\u001f\b\f\n\r\t\u000b\u007f\u000e", "é日\"\\/", "x".repeat(30) + "日".repeat(3)]));
// JSON.parse of substrings (parsed in place) and of a fresh concatenation; errors report positions in the substring
const big = "x".repeat(20) + '{"a":[1,2,{"b":"日本\\n"}],"c":"' + "y".repeat(30) + '"}' + "z".repeat(20);
const inner = big.slice(20, big.length - 20);
console.log(show(JSON.parse(inner)), show(JSON.parse(inner.trim())), show(JSON.parse(("  " + inner).trimStart())));
for (const t of [big.slice(15, big.length - 20), big.slice(20, big.length - 25), "[1, 2" + "日".repeat(20) + "]", ("[" + "1,".repeat(20)).slice(1)]) {
  try { JSON.parse(t); console.log("ok?"); } catch (e) { console.log((e as Error).message); }
}
const lines = (big + "\n" + inner + "\n" + inner).split("\n");
for (const l of lines) { try { console.log(show(JSON.parse(l))); } catch (e) { console.log((e as Error).message); } }
