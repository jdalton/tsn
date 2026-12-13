// @formulajs/formulajs: spreadsheet functions over generated ranges: statistics, lookups, financial, date, text, logical,
// engineering and math functions, including the error values they return.
import * as F from "@formulajs/formulajs";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const f = (x: any) => (typeof x == "number" ? (Number.isFinite(x) ? x.toFixed(6) : String(x)) : x instanceof Error ? x.message : x instanceof Date ? x.getFullYear() + "-" + x.getMonth() + "-" + x.getDate() : String(x));
let h = 217, acc = 0, errs = 0;
for (let i = 0; i < 2600; i++) {
  const xs: number[] = [], ys: number[] = []; for (let k = 0; k < 40; k++) { xs.push(rnd(100000) / 100); ys.push(xs[k] * 0.7 + rnd(1000) / 100); }
  const table = xs.slice(0, 8).map((x, k) => [k + 1, word(), x, ys[k]]), txt = word() + " " + word() + " " + word(), n = rnd(1000), d1 = new Date(2015 + rnd(10), rnd(12), 1 + rnd(28), 12), d2 = new Date(d1.getFullYear(), d1.getMonth(), d1.getDate() + rnd(900), 12);
  const out = [F.SUM(xs), F.AVERAGE(xs), F.MEDIAN(xs), F.STDEV.S(xs), F.VAR.P(xs), F.PERCENTILE.INC(xs, 0.9), F.QUARTILE.EXC(xs, 1), F.CORREL(xs, ys), F.SLOPE(ys, xs), F.INTERCEPT(ys, xs), F.FORECAST(50, ys, xs), F.RSQ(ys, xs), F.LARGE(xs, 3), F.SMALL(xs, 3), F.RANK.EQ(xs[5], xs), F.COUNTIF(xs, ">500"), F.SUMIF(xs, "<=250"), F.AVERAGEIF(xs, ">100"), F.SUMPRODUCT(xs.slice(0, 5), ys.slice(0, 5)), F.GEOMEAN(xs.map(x => x + 1)), F.HARMEAN(xs.map(x => x + 1)), F.SKEW(xs), F.KURT(xs), F.MODE.SNGL([1, 2, 2, n % 3]), F.TRIMMEAN(xs, 0.2), F.NORM.DIST(n / 100, 5, 2, true), F.NORM.INV(0.05 + (n % 90) / 100, 0, 1), F.T.DIST(1.5, 10 + n % 20, true), F.BINOM.DIST(3, 10, 0.3 + (n % 5) / 10, false), F.POISSON.DIST(4, 2 + n % 5, true), F.CHISQ.DIST(3, 4, true), F.CONFIDENCE.NORM(0.05, 2.5, 50),
    F.VLOOKUP(3, table, 2, false), F.VLOOKUP(n % 12, table, 3, true), F.HLOOKUP(1, [[1, 2, 3], ["a", "b", "c"]], 2, false), F.INDEX(table, 2 + n % 5, 2), F.MATCH(4, table.map(r => r[0]), 0), F.CHOOSE(1 + n % 3, "x", "y", "z"), F.TRANSPOSE(table.slice(0, 2)).length,
    F.PMT(0.05 / 12, 120 + n, 100000), F.FV(0.06 / 12, 10 + n % 50, -200, -500, 1), F.NPV(0.1, -10000, 3000, 4200, 6800), F.IRR([-70000, 12000, 15000, 18000, 21000, 26000], 0.1), F.PV(0.08 / 12, 240, 500), F.NPER(0.01, -100 - n, 10000), F.RATE(48, -200, 8000), F.SLN(30000, 7500, 10), F.DB(1000000, 100000, 6, 1 + n % 6, 7), F.EFFECT(0.0525, 4), F.CUMIPMT(0.09 / 12, 360, 125000, 13, 24, 0), F.XNPV(0.09, [-10000, 2750, 4250], ["01/01/2008", "03/01/2008", "10/30/2008"]),
    F.DAYS(d2, d1), F.DATEDIF(d1, d2, "M"), F.EDATE(d1, n % 24), F.EOMONTH(d1, 1), F.WEEKDAY(d1, 2), F.WEEKNUM(d1), F.NETWORKDAYS(d1, d2), F.WORKDAY(d1, n % 60), F.DAYS360(d1, d2), F.YEAR(d2) + F.MONTH(d2) + F.DAY(d2),
    F.CONCATENATE(txt, "-", n), F.LEFT(txt, 3) + F.RIGHT(txt, 2) + F.MID(txt, 2, 4), F.UPPER(txt) + F.PROPER(txt), F.SUBSTITUTE(txt, "a", "@", 1), F.FIND("e", txt + "e"), F.SEARCH("A", txt + "a"), F.LEN(txt), F.TRIM("  " + txt + "  "), F.REPT("ab", n % 5), F.TEXT(n / 7, "0.00"), F.VALUE("1,234.5") + F.NUMBERVALUE("2.5"), F.TEXTJOIN("|", true, [txt, "", n]), F.EXACT(txt, txt.toLowerCase()), F.CODE(txt) + F.CHAR(65 + n % 26), F.ROMAN(1 + n), F.ARABIC("MCMXCIV"), F.DOLLAR(n * 12.345, 2), F.FIXED(n * 1234.5678, 1, false), F.CLEAN(txt + "\u0007"), F.UNICHAR(9731),
    F.IF(n > 500, "hi", "lo"), F.IFERROR(F.SQRT(-1), "neg"), F.AND(n > 1, n < 900), F.XOR(n % 2, n % 3), F.SWITCH(n % 4, 0, "zero", 1, "one", "many"), F.IFS(n < 100, "s", n < 500, "m", true, "l"), F.ISNUMBER(txt), F.ISERROR(F.VLOOKUP(99, table, 2, false)),
    F.ROUND(n / 7, 2), F.CEILING(n / 7, 0.5), F.FLOOR.MATH(-n / 7, 2), F.MOD(-n, 7), F.POWER(1.01, n % 300), F.GCD(n + 12, 36), F.LCM(n % 20 + 1, 12), F.FACT(n % 15), F.COMBIN(20, n % 20), F.QUOTIENT(n, 7), F.MROUND(n, 25), F.SUMSQ(xs.slice(0, 6)), F.LOG(n + 1, 3), F.ATAN2(n - 500, 100), F.DEGREES(F.ACOS((n % 200) / 100 - 1)), F.BASE(n, 2 + n % 15), F.DECIMAL("FF", 16), F.TRUNC(-n / 7, 1), F.SIGN(n - 500), F.MULTINOMIAL(2, 3, n % 5), F.SERIESSUM(0.5, 0, 1, [1, 2, 3, n % 9]),
    F.DEC2BIN(n % 512), F.HEX2DEC("1F" + (n % 16).toString(16)), F.BITAND(n, 0x55), F.BITXOR(n, 0xff), F.CONVERT(n, "mi", "km"), F.CONVERT(n % 100, "C", "F"), F.DELTA(n % 2, 1), F.ERF(n / 1000), F.COMPLEX(3, n % 9), F.IMABS("3+4i"), F.IMPRODUCT("1+2i", "3-" + (1 + n % 5) + "i"), F.BESSELJ(1.9, n % 4)];
  for (const v of out) if (v instanceof Error) errs++;
  const s = out.map(f).join(";"); acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "errors", errs, "hash", h);
