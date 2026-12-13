// Number(x), Number.isInteger / isNaN / isFinite, isNaN / isFinite: a number argument takes an inline path
// (src/lir_opt.rs NUM_FAST), anything else the native.
const vals: any[] = [0, -0, 1.5, -2, 2 ** 53, 2 ** 53 + 2, -(2 ** 60), 1e308, Infinity, -Infinity, NaN, "12", "x", null, undefined, true, 10n, { valueOf() { return 7; } }, [3], 4.000000000000001];
const out: string[] = [];
for (const v of vals) {
  let n: any;
  try { n = Number(v); } catch (e) { n = "E"; }
  out.push([Object.is(n, -0) ? "-0" : String(n), Number.isInteger(v), Number.isNaN(v), Number.isFinite(v),
    typeof v === "bigint" ? "-" : isNaN(v), typeof v === "bigint" ? "-" : isFinite(v)].join("/"));
}
console.log(out.join(" "));
let c = 0;
for (let i = 0; i < 1000; i++) { const x = i / 4; if (Number.isInteger(x)) c += Number(x); if (!isFinite(1 / (i - 500))) c += 1000; }
console.log(c);
