export {};
// tsn-regex-c16
// every code unit against case-insensitive patterns (compiled matchers: src/regex_c.rs; Canonicalize of ES 22.2.2.7.3)
function units(re: RegExp, wide: boolean): string {
  const out: number[] = [];
  for (let u = 0; u < (wide ? 65536 : 256); u++) if (re.test(String.fromCharCode(u) + (wide ? "" : ""))) out.push(u);
  return out.length + ": " + out.slice(0, 40).join(",");
}
const res: RegExp[] = [/k/i, /s/i, /[à-ÿ]/i, /σ/i, /ǅ/i, /ß/i, /ſ/i, /µ/i, /K/i, /Ω/i, /[α-ω]/i, /ẞ/i, /i/i, /İ/i, /ı/i, /[^a-z]/i, /\w/i, /\W/i, /[\w-]/i,
  /k/iu, /s/iu, /ß/iu, /K/iu, /ſ/iu, /ẞ/iu, /ÿ/iu, /[à-þ]/iu, /µ/iu, /μ/iu, /\w/iu, /\W/iu, /[^k]/iu, /Å/iu, /Å/iu];
for (const re of res) console.log(String(re), units(re, !re.unicode), units(re, false));
// a Latin-1 subject against the same, through the one-byte matcher
for (const re of res) { let s = ""; for (let u = 0; u < 256; u++) s += String.fromCharCode(u); const g = new RegExp(re.source, re.flags + "g"); console.log(String(re), (s.match(g) || []).length); }
