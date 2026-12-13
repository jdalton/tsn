// JSON.parse numbers (integers, short decimals read exactly as M / 10^k, long ones and exponents through the general path) and
// JSON.stringify strings (runs of plain bytes, escapes, multi-byte characters, lone surrogates), through the typed and dynamic paths.
interface Row { n: number; s: string }

const nums = ["0", "-0", "-0.0", "0.1", "0.2", "0.30000000000000004", "1.5", "-2.75", "123.45", "99999.99", "0.000001", "0.0000001",
  "123456789012345", "1234567890123456", "12345678901234567", "1.234567890123456", "12345.678901234", "123456789012.345",
  "9007199254740993", "1e21", "1.5e3", "2.2250738585072014e-308", "1.7976931348623157e308", "5e-324", "0.1e1", "100.0", "3.14159265358979"];
const text = "[" + nums.map((x, i) => '{"n":' + x + ',"s":"v' + i + '"}').join(",") + "]";
const typed = JSON.parse(text) as Row[];
const dyn = JSON.parse(text);
const out: string[] = [];
for (let i = 0; i < nums.length; i++) out.push(nums[i] + "=" + String(typed[i].n) + (Object.is(typed[i].n, -0) ? "(-0)" : "") + "/" + String(dyn[i].n));
console.log(out.join(" "));
console.log(JSON.stringify(typed));

const strs = ["plain ascii text", "quote \" and backslash \\ inside", "tab\tnew\nline\rcr\bbs\fff", "ctl \u0001\u001f end",
  "héllo wörld", "日本語のテキスト", "emoji 😀 pair", "lone \ud800 high", "lone \udc00 low", "mixed \ud800\" x", "í­", "퟿",
  "", "a", "exactly twelve", "a long string that goes on for quite a while without any special characters at all, just text"];
console.log(JSON.stringify(strs));
const back = JSON.parse(JSON.stringify(strs)) as string[];
console.log(back.every((s, i) => s === strs[i]), back.map((s) => s.length).join(","));
const rows: Row[] = strs.map((s, i) => ({ n: i / 4, s }));
const rt = JSON.parse(JSON.stringify(rows)) as Row[];
console.log(JSON.stringify(rt) === JSON.stringify(rows), rt.map((r) => r.s.length + ":" + r.n).join(" "));
