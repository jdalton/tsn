// Intl.NumberFormat / PluralRules beyond en's decimal and percent styles: the "currency" and "unit" styles (en data),
// notation scientific / engineering / compact (en, en-GB), and the other locales of NUM_LOCALES / PLURAL_RULES (number
// symbols, grouping, plural rules). Loaded when a program's text names NumberFormat, PluralRules, currency, notation or
// en-GB (src/nodelib.rs ON_DEMAND_BY), so other programs (pi) do not carry its code and data: it then makes every
// NumberFormat (./intl.ts's constructor hands over: setNumX) and replaces Intl.PluralRules and the two supportedLocalesOf.
// Without it those are refused by ./intl.ts, loudly. Data in ./intl_en_tables.ts, made and checked against Node by
// tools/v2-intl-en.js.
import { Intl, NumberFormatImpl, setNumX, canon, stringOption, numberOption, optionsOf, resolveLocale, enOnly, getCanonicalLocales, ROUNDING, SIGNS, DIGIT_OPTIONS } from "./intl.ts";
import { UNITS, PER_UNITS, CURRENCIES, CURRENCIES_GB, NUM_LOCALES, PLURAL_RULES } from "./intl_en_tables.ts";

declare function __tsn2_unsupported(what: string): never;
declare function __tsn2_icu_number(x: number, opt: number[]): string;

const NF = "Intl.NumberFormat";

// tab-split rows of a table, parsed on first use; the first field is the key
function parseTable(text: string): Map<string, string[]> {
  const m = new Map<string, string[]>();
  for (const line of text.split("\n")) {
    const f = line.split("\t");
    m.set(f[0], f.slice(1));
  }
  return m;
}
// en cardinal plural of a number as shown: "one" when it is 1 without fraction digits (sign aside)
function shownOne(s: string): boolean {
  const c = s.charCodeAt(0);
  return (c === 45 || c === 43 ? s.slice(1) : s) === "1";
}

const tables: Map<string, string[]>[] = [];
function table(i: number): Map<string, string[]> {
  let m = tables[i];
  if (m === undefined) {
    m = parseTable(i === 0 ? UNITS : i === 1 ? PER_UNITS : i === 2 ? CURRENCIES : i === 3 ? NUM_LOCALES : i === 4 ? PLURAL_RULES : CURRENCIES_GB);
    tables[i] = m;
  }
  return m;
}
// ---- other locales (NUM_LOCALES, PLURAL_RULES of ./intl_en_tables.ts) ----
// the locale given (a string or a one-element list) when its canonical tag has a line in `which` (3: NUM_LOCALES, 4:
// PLURAL_RULES by tag or language), else "" (resolveLocale decides: en, the default, or a refusal)
function otherLocale(locales: unknown, which: number): string {
  let l: unknown = locales;
  if (Array.isArray(l) && l.length === 1) l = l[0];
  if (typeof l !== "string") return "";
  const low = l.toLowerCase();
  if (low === "en" || low === "en-us") return "";
  const t = canon(l, 0);
  if (t === "" || t.indexOf("-u-") >= 0 || t.indexOf("-x-") >= 0) return "";
  if (table(which).has(t)) return t;
  if (which === 4) {
    const lang = t.split("-")[0];
    if (table(4).has(lang) && table(3).has(t)) return lang;   // a tag with number data whose rules are its language's
  }
  return "";
}
// en's ungrouped number (sign, digits, "." fraction; NaN / ∞) in locale data d (a NUM_LOCALES row): its symbols,
// its grouping for useGrouping g, the percent prefix / suffix (as tools/v2-intl-en.js numLocal)
function numLocal(d: string[], s: string, g: string, percent: boolean): string {
  let sign = "";
  let b = s;
  const c0 = b.charCodeAt(0);
  if (c0 === 45 || c0 === 43) {
    sign = c0 === 45 ? d[2] : d[3];
    b = b.slice(1);
  }
  if (b === "NaN") b = d[4];
  else if (b !== "∞") {
    const dot = b.indexOf(".");
    let ip = dot < 0 ? b : b.slice(0, dot);
    const fp = dot < 0 ? "" : d[0] + b.slice(dot + 1);
    const lmin = Number(d[5]);
    const min = g === "always" ? 1 : g === "min2" ? Math.max(2, lmin) : lmin;
    if (g !== "" && ip.length >= 3 + min) {
      let out = ip.slice(ip.length - 3);
      let rest = ip.slice(0, ip.length - 3);
      const sz = Number(d[6]) > 0 ? Number(d[6]) : 3;
      while (rest.length > sz) {
        out = rest.slice(rest.length - sz) + d[1] + out;
        rest = rest.slice(0, rest.length - sz);
      }
      ip = rest + d[1] + out;
    }
    b = ip + fp;
  }
  return percent ? sign + d[7] + b + d[8] : sign + b;
}
// IsWellFormedUnitIdentifier: a simple unit, or <simple>-per-<simple>
function unitOk(u: string): boolean {
  if (table(0).has(u)) return true;
  const i = u.indexOf("-per-");
  return i > 0 && table(0).has(u.slice(0, i)) && table(0).has(u.slice(i + 5));
}
// the unit pattern ({0}) for display index d (long 0, short 1, narrow 2) and the shown number s
function unitPattern(u: string, d: number, s: string): string {
  const k = d * 2 + (shownOne(s) ? 0 : 1);
  const simple = table(0).get(u);
  if (simple !== undefined) return simple[k];
  const own = table(1).get(u);
  if (own !== undefined) return own[k];
  const i = u.indexOf("-per-");
  return table(0).get(u.slice(i + 5))![6 + d].replace("{0}", table(0).get(u.slice(0, i))![k]);
}
function isAlpha3(c: string): boolean {
  if (c.length !== 3) return false;
  for (let i = 0; i < 3; i++) {
    const k = c.charCodeAt(i) | 32;
    if (k < 97 || k > 122) return false;
  }
  return true;
}
const NBSP = "\u00a0";
// a currency's en data: digits, symbol prefix, narrow symbol prefix, name (one), name (other)
function currencyData(code: string): string[] {
  return table(2).get(code) ?? ["2", code + NBSP, code + NBSP, code, code];
}


// scientific / engineering / compact (en, en-GB): the digits rounded half away from zero at the place the notation keeps
// (toExponential: ties to the larger magnitude), the exponent / magnitude taken again from the rounded value (999.95K → 1M)
function fmtNotation(nf: NumberFormatImpl, st: NumState, x: number): string {
  // the sign as the standard formatter shows it (signDisplay; -0 included)
  const p = __tsn2_icu_number(x !== x ? x : x === 0 ? x : x < 0 ? -1 : 1, nf.__opt);
  const c0 = p.charCodeAt(0);
  const sign = c0 === 45 || c0 === 43 ? p.slice(0, 1) : "";
  if (x !== x) return sign + "NaN";
  const a = Math.abs(x);
  if (a === Infinity) return sign + "∞";
  const sci = st.notation !== "compact";
  let digits = "0"; // the significant digits of the rounded value, and its exponent
  let e = 0;
  if (a !== 0) {
    // ICU rounds the shortest round-trip digits (as String(x)), not the exact binary value: 9.99 with
    // minimumSignificantDigits 3 is 9.99E0, 5e-324 is 5E-324
    const sh = a.toExponential().split("e");
    const e0 = Number(sh[1]);
    let keep = 0; // significant digits kept
    if (!sci) keep = e0 < 0 ? 2 : Math.max(2, e0 - (e0 >= 15 ? 12 : e0 - (e0 % 3)) + 1);
    else if (nf.__maxSig > 0) keep = nf.__maxSig;
    else keep = (st.notation === "engineering" ? (e0 - Math.floor(e0 / 3) * 3) + 1 : 1) + nf.__maxFrac;
    if (!sci && e0 < 3 && e0 >= 0) keep = Math.max(2, e0 + 1);
    digits = sh[0].replace(".", "");
    e = e0;
    if (digits.length > keep) {
      // round half away from zero (halfExpand) at keep digits; a carry out of the first digit raises the exponent
      const up = digits.charCodeAt(keep) >= 53;
      digits = digits.slice(0, keep);
      if (up) {
        let i = keep - 1;
        while (i >= 0 && digits.charCodeAt(i) === 57) i--;
        if (i < 0) {
          digits = "1";
          e++;
        } else digits = digits.slice(0, i) + String.fromCharCode(digits.charCodeAt(i) + 1);
      }
    }
  }
  // the integer digits before the point: 1 (scientific), 1-3 (engineering, compact), more past T; the exponent / suffix
  let E = 0;
  if (st.notation === "scientific") E = e;
  else if (st.notation === "engineering") E = Math.floor(e / 3) * 3;
  else E = e < 3 ? 0 : e >= 15 ? 12 : e - (e % 3);
  const k = e - E + 1; // integer digits (≤ 0: a value below 1)
  let ip = "";
  let fp = "";
  if (k <= 0) {
    ip = "0";
    fp = "0".repeat(-k) + digits;
  } else if (digits.length <= k) ip = digits + "0".repeat(k - digits.length);
  else {
    ip = digits.slice(0, k);
    fp = digits.slice(k);
  }
  // trailing zeros of the fraction down to the minimum (compact: none; significant digits: minSig in all)
  let minF = sci ? (nf.__maxSig > 0 ? Math.max(0, nf.__minSig - k) : nf.__minFrac) : 0;
  let end = fp.length;
  while (end > minF && fp.charCodeAt(end - 1) === 48) end--;
  fp = fp.slice(0, end);
  while (fp.length < minF) fp += "0";
  if (!sci) {
    const g = nf.__grouping;
    const min = g === "always" ? 1 : g === "min2" ? 2 : 1;
    if (g !== "" && ip.length >= 3 + min) {
      let out = ip.slice(ip.length - 3);
      let rest = ip.slice(0, ip.length - 3);
      while (rest.length > 3) {
        out = rest.slice(rest.length - 3) + "," + out;
        rest = rest.slice(0, rest.length - 3);
      }
      ip = rest + "," + out;
    }
  }
  const num = fp === "" ? ip : ip + "." + fp;
  if (sci) return sign + num + "E" + E;
  if (E === 0) return sign + num;
  const gb = nf.__locale === "en-GB";
  const suf = st.compact === "long" ? (E === 3 ? " thousand" : E === 6 ? " million" : E === 9 ? " billion" : " trillion")
    : E === 3 ? (gb ? "k" : "K") : E === 6 ? (gb ? "m" : "M") : E === 9 ? (gb ? "bn" : "B") : gb ? "tn" : "T";
  return sign + num + suf;
}

// a NumberFormat's state beyond ./intl.ts's fields (nf.__x)
class NumState {
  currency = "";
  cdisplay = "symbol";
  csign = "standard";
  unit = "";
  udisplay = "short";
  ld: string[] | undefined = undefined; // another locale's NUM_LOCALES row (nf.__opt then without grouping)
  notation = "standard";
  compact = "short"; // compactDisplay
}

// the NumberFormat constructor (ECMA-402 InitializeNumberFormat; ./intl.ts's own is the en decimal / percent part of it)
function init(nf: NumberFormatImpl, locales: unknown, options: unknown): void {
  const st = new NumState();
  nf.__x = st;
  const other = otherLocale(locales, 3);
  nf.__locale = other !== "" ? other : resolveLocale(locales, NF);
  st.ld = other !== "" ? table(3).get(other) : undefined;
  const o = optionsOf(options);
  stringOption(o, "localeMatcher", ["lookup", "best fit"], "best fit", NF);
  const ns = o.numberingSystem;
  if (ns !== undefined && String(ns) !== "latn") __tsn2_unsupported(NF + ' with numberingSystem "' + String(ns) + '" (only latn)');
  // SetNumberFormatUnitOptions: currency and unit are checked whatever the style
  const style = stringOption(o, "style", ["decimal", "percent", "currency", "unit"], "decimal", NF);
  const cv = o.currency;
  if (cv === undefined) {
    if (style === "currency") throw new TypeError("Currency code is required with currency style.");
  } else {
    st.currency = String(cv);
    if (!isAlpha3(st.currency)) throw new RangeError("Invalid currency code : " + st.currency);
    st.currency = st.currency.toUpperCase();
  }
  st.cdisplay = stringOption(o, "currencyDisplay", ["code", "symbol", "narrowSymbol", "name"], "symbol", NF);
  st.csign = stringOption(o, "currencySign", ["standard", "accounting"], "standard", NF);
  const uv = o.unit;
  if (uv === undefined) {
    if (style === "unit") throw new TypeError("Invalid unit argument for Intl.NumberFormat() ''");
  } else {
    st.unit = String(uv);
    if (!unitOk(st.unit)) throw new RangeError("Invalid unit argument for Intl.NumberFormat() '" + st.unit + "'");
  }
  st.udisplay = stringOption(o, "unitDisplay", ["short", "narrow", "long"], "short", NF);
  if (other !== "" && (style === "unit" || (style === "currency" && other !== "en-GB"))) __tsn2_unsupported(NF + ' with style "' + style + '" for the locale "' + other + '": only en data is shipped');
  nf.__style = style;
  const notation = stringOption(o, "notation", ["standard", "scientific", "engineering", "compact"], "standard", NF);
  st.notation = notation;
  if (notation !== "standard") {
    // (en / en-US / en-GB, the decimal style, the default rounding; compact: its own digits, none given)
    if (style !== "decimal" || (other !== "" && other !== "en-GB")) __tsn2_unsupported(NF + ' with notation "' + notation + '" and style "' + style + '" / locale "' + nf.__locale + '" (only decimal, en / en-GB)');
    for (const k of ["minimumIntegerDigits", "roundingIncrement", "roundingMode", "roundingPriority", "trailingZeroDisplay"]) if (o[k] !== undefined) __tsn2_unsupported(NF + ' with notation "' + notation + '" and ' + k);
    if (notation === "compact") for (const k of ["minimumFractionDigits", "maximumFractionDigits", "minimumSignificantDigits", "maximumSignificantDigits"]) if (o[k] !== undefined) __tsn2_unsupported(NF + ' with notation "compact" and ' + k);
  }
  // digit options (ECMA-402 SetNumberFormatDigitOptions)
  const minInt = numberOption(o, "minimumIntegerDigits", 1, 21, 1);
  const ri = o.roundingIncrement;
  if (ri !== undefined && Number(ri) !== 1) __tsn2_unsupported(NF + " with roundingIncrement other than 1");
  nf.__rounding = stringOption(o, "roundingMode", ROUNDING, "halfExpand", NF);
  const rp = stringOption(o, "roundingPriority", ["auto", "morePrecision", "lessPrecision"], "auto", NF);
  if (rp !== "auto") __tsn2_unsupported(NF + ' with roundingPriority "' + rp + '" (only auto)');
  nf.__tzd = stringOption(o, "trailingZeroDisplay", ["auto", "stripIfInteger"], "auto", NF);
  const cdigits = style === "currency" ? Number(currencyData(st.currency)[0]) : -1;
  const defMin = cdigits >= 0 ? cdigits : 0;
  const defMax = cdigits >= 0 ? cdigits : style === "percent" ? 0 : 3;
  nf.__minInt = minInt;
  nf.__minSig = 0;
  nf.__maxSig = 0;
  nf.__minFrac = defMin;
  nf.__maxFrac = defMax;
  if (o.minimumSignificantDigits !== undefined || o.maximumSignificantDigits !== undefined) {
    const lo = numberOption(o, "minimumSignificantDigits", 1, 21, 1);
    const hi = numberOption(o, "maximumSignificantDigits", lo, 21, 21);
    nf.__minSig = lo;
    nf.__maxSig = hi;
  } else if (o.minimumFractionDigits !== undefined || o.maximumFractionDigits !== undefined) {
    let lo = numberOption(o, "minimumFractionDigits", 0, 100, -1);
    let hi = numberOption(o, "maximumFractionDigits", 0, 100, -1);
    if (lo < 0) lo = Math.min(defMin, hi);
    else if (hi < 0) hi = Math.max(defMax, lo);
    else if (lo > hi) throw new RangeError("maximumFractionDigits value is out of range.");
    nf.__minFrac = lo;
    nf.__maxFrac = hi;
  }
  st.compact = stringOption(o, "compactDisplay", ["short", "long"], "short", NF);
  // useGrouping: true → "always", a falsy value → none; "true" / "false" count as not given (ECMA-402 2023)
  const ug = o.useGrouping;
  let g = notation === "compact" ? "min2" : "auto";
  if (ug === true) g = "always";
  else if (ug !== undefined && !ug) g = "";   // (false, and every other falsy value: 0, null, "", NaN)
  else if (ug === "always" || ug === "auto" || ug === "min2") g = ug;
  else if (ug !== undefined && ug !== "true" && ug !== "false") throw new RangeError("Value " + String(ug) + " out of range for " + NF + " options property useGrouping");
  nf.__grouping = g;
  nf.__sign = stringOption(o, "signDisplay", SIGNS, "auto", NF);
  const ridx = ROUNDING.indexOf(nf.__rounding);
  const sidx = SIGNS.indexOf(nf.__sign);
  const gidx = g === "always" ? 0 : g === "min2" ? 1 : g === "" ? 2 : 3;
  // the order of NOPT in icu/src/lib.rs
  nf.__opt = [minInt, nf.__minFrac, nf.__maxFrac, nf.__minSig, nf.__maxSig, ridx, st.ld !== undefined ? 2 : gidx, sidx, style === "percent" ? 2 : 0, nf.__tzd === "stripIfInteger" ? 1 : 0];
}

// format (x: a number): en's digits from icu, then the notation, the locale, the percent / unit / currency pattern
function format(nf: NumberFormatImpl, x: number): string {
  const st = nf.__x as NumState;
  if (st.notation !== "standard") return fmtNotation(nf, st, x);
  let s = __tsn2_icu_number(x, nf.__opt);
  const style = nf.__style;
  if (st.ld !== undefined && style !== "currency") return numLocal(st.ld, s, nf.__grouping, style === "percent");
  if (st.ld !== undefined) s = numLocal(st.ld, s, nf.__grouping, false);   // (en-GB: en's symbols)
  if (style === "decimal") return s;
  if (style === "percent") return s + "%";
  if (style === "unit") return unitPattern(st.unit, st.udisplay === "long" ? 0 : st.udisplay === "short" ? 1 : 2, s).replace("{0}", s);
  // currency: the sign, the symbol / code, the number; a negative in parentheses for accounting; or the number and the name
  let c = currencyData(st.currency);
  if (nf.__locale === "en-GB") {
    const g = table(5).get(st.currency);
    if (g !== undefined) c = [c[0], g[0], g[1], g[2], g[3]];
  }
  const disp = st.cdisplay;
  if (disp === "name") return s + " " + (shownOne(s) ? c[3] : c[4]);
  let p = disp === "code" ? st.currency + NBSP : disp === "narrowSymbol" ? c[2] : c[1];
  const c0 = s.charCodeAt(0);
  const sign = c0 === 45 || c0 === 43 ? s.slice(0, 1) : "";
  const body = sign === "" ? s : s.slice(1);
  const b0 = body.charCodeAt(0);
  // ICU's currency spacing: the NBSP after a symbol that ends in a letter only before a digit (not NaN / ∞)
  if (!(b0 >= 48 && b0 <= 57) && p.endsWith(NBSP)) p = p.slice(0, p.length - 1);
  return sign === "-" && st.csign === "accounting" ? "(" + p + body + ")" : sign + p + body;
}

// resolvedOptions: field order as in Node; absent fields are left out
function resolved(nf: NumberFormatImpl): Record<string, unknown> {
  const st = nf.__x as NumState;
  const g = nf.__grouping;
  const r: Record<string, unknown> = {
    locale: nf.__locale,
    numberingSystem: "latn",
    style: nf.__style,
  };
  if (nf.__style === "currency") {
    r.currency = st.currency;
    r.currencyDisplay = st.cdisplay;
    r.currencySign = st.csign;
  } else if (nf.__style === "unit") {
    r.unit = st.unit;
    r.unitDisplay = st.udisplay;
  }
  r.minimumIntegerDigits = nf.__minInt;
  if (st.notation === "compact") {
    r.minimumFractionDigits = 0;
    r.maximumFractionDigits = 0;
    r.minimumSignificantDigits = 1;
    r.maximumSignificantDigits = 2;
  } else if (nf.__maxSig > 0) {
    r.minimumSignificantDigits = nf.__minSig;
    r.maximumSignificantDigits = nf.__maxSig;
  } else {
    r.minimumFractionDigits = nf.__minFrac;
    r.maximumFractionDigits = nf.__maxFrac;
  }
  r.useGrouping = g === "always" ? "always" : g === "min2" ? "min2" : g === "" ? false : "auto";
  r.notation = st.notation;
  if (st.notation === "compact") r.compactDisplay = st.compact;
  r.signDisplay = nf.__sign;
  r.roundingIncrement = 1;
  r.roundingMode = nf.__rounding;
  r.roundingPriority = st.notation === "compact" ? "morePrecision" : "auto";
  r.trailingZeroDisplay = nf.__tzd;
  return r;
}

setNumX({ init: init, format: format, resolved: resolved });

// the plural category of a shown number (no sign) under rules "cat:cond;..." (tools/v2-intl-en.js pluralOf, the same
// steps): cond = and-terms joined by "|", terms by "&", operand[%m](=|!=)values / ranges a..b; operands n i v f t
function pluralOf(rules: string, s: string): string {
  if (rules === "") return "other";
  const dot = s.indexOf(".");
  const fs = dot < 0 ? "" : s.slice(dot + 1);
  let tz = fs.length;
  while (tz > 0 && fs.charCodeAt(tz - 1) === 48) tz--;
  const n = Number(s);
  const i = Number(dot < 0 ? s : s.slice(0, dot));
  const v = fs.length;
  const f = fs === "" ? 0 : Number(fs);
  const t = tz === 0 ? 0 : Number(fs.slice(0, tz));
  for (const r of rules.split(";")) {
    const c = r.indexOf(":");
    for (const and of r.slice(c + 1).split("|")) {
      let ok = true;
      for (const term of and.split("&")) {
        const ne = term.indexOf("!=");
        const at = ne >= 0 ? ne : term.indexOf("=");
        const lhs = term.slice(0, at);
        const pct = lhs.indexOf("%");
        const op = lhs.charAt(0);
        let x = op === "n" ? n : op === "i" ? i : op === "v" ? v : op === "f" ? f : t;
        if (pct >= 0) x = x % Number(lhs.slice(pct + 1));
        let hit = false;
        for (const item of term.slice(at + (ne >= 0 ? 2 : 1)).split(",")) {
          const dd = item.indexOf("..");
          if (dd < 0 ? x === Number(item) : x >= Number(item.slice(0, dd)) && x <= Number(item.slice(dd + 2)) && x === Math.floor(x)) hit = true;
        }
        if (hit === ne >= 0) {
          ok = false;
          break;
        }
      }
      if (ok) return r.slice(0, c);
    }
  }
  return "other";
}

// ---- Intl.PluralRules (replacing ./intl.ts's en one): en and the languages of PLURAL_RULES ----
// The operands come from the number as the digit options round and show it (a NumberFormat without grouping): cardinal
// "one" when the integer part is 1 and no fraction digit is shown, else "other"; ordinal one / two / few for n % 10 = 1 / 2 / 3
// but not n % 100 = 11 / 12 / 13. Every en plural range is "other". Other languages are refused (no data).
const PR = "Intl.PluralRules";
class PluralRulesImpl {
  __locale: string;
  __type: string;
  __nf: NumberFormatImpl;
  __rules: string[]; // PLURAL_RULES row: cardinal, ordinal, their categories
  constructor(locales: unknown, options: unknown) {
    const other = otherLocale(locales, 4);
    this.__locale = other !== "" ? other : enOnly(locales, PR);
    this.__rules = table(4).get(other !== "" ? other : "en") as string[];
    const o = optionsOf(options);
    stringOption(o, "localeMatcher", ["lookup", "best fit"], "best fit", PR);
    this.__type = stringOption(o, "type", ["cardinal", "ordinal"], "cardinal", PR);
    stringOption(o, "roundingMode", ROUNDING, "halfExpand", PR);
    stringOption(o, "roundingPriority", ["auto", "morePrecision", "lessPrecision"], "auto", PR);
    stringOption(o, "trailingZeroDisplay", ["auto", "stripIfInteger"], "auto", PR);
    const d: Record<string, unknown> = { useGrouping: false };
    for (const k of DIGIT_OPTIONS) if (o[k] !== undefined) d[k] = o[k];
    this.__nf = new NumberFormatImpl("en", d);
  }
  resolvedOptions(): Record<string, unknown> {
    const n = this.__nf.resolvedOptions();
    const r: Record<string, unknown> = { locale: this.__locale, type: this.__type, minimumIntegerDigits: n.minimumIntegerDigits };
    if (n.minimumSignificantDigits !== undefined) {
      r.minimumSignificantDigits = n.minimumSignificantDigits;
      r.maximumSignificantDigits = n.maximumSignificantDigits;
    } else {
      r.minimumFractionDigits = n.minimumFractionDigits;
      r.maximumFractionDigits = n.maximumFractionDigits;
    }
    r.pluralCategories = this.__rules[this.__type === "cardinal" ? 2 : 3].split(",");
    r.roundingIncrement = n.roundingIncrement;
    r.roundingMode = n.roundingMode;
    r.roundingPriority = n.roundingPriority;
    r.trailingZeroDisplay = n.trailingZeroDisplay;
    return r;
  }
  select(value?: unknown): string {
    if (!(this instanceof PluralRulesImpl)) throw new TypeError("Method Intl.PluralRules.prototype.select called on incompatible receiver " + String(this));
    if (typeof value === "bigint") throw new TypeError("Cannot convert a BigInt value to a number");
    const x = Number(value);
    if (!isFinite(x)) return "other";
    let s = this.__nf.__format(x);
    if (s.charCodeAt(0) === 45) s = s.slice(1);   // "-"
    return pluralOf(this.__rules[this.__type === "cardinal" ? 0 : 1], s);
  }
  selectRange(start: unknown, end: unknown): string {
    if (!(this instanceof PluralRulesImpl)) throw new TypeError("Method Intl.PluralRules.prototype.selectRange called on incompatible receiver " + String(this));
    if (start === undefined) throw new TypeError("Invalid startRange : undefined");
    if (end === undefined) throw new TypeError("Invalid endRange : undefined");
    const a = Number(start), b = Number(end);
    if (a !== a) throw new RangeError("Invalid startRange : NaN");
    if (b !== b) throw new RangeError("Invalid endRange : NaN");
    return "other";
  }
}
const PluralRules = function (this: unknown, a?: unknown, b?: unknown): object {
  if (new.target === undefined) throw new TypeError("Constructor Intl.PluralRules requires 'new'");
  return new PluralRulesImpl(a, b);
};
Object.defineProperty(PluralRules, "name", { value: "PluralRules" });
Object.defineProperty(PluralRules, "length", { value: 0 });
(PluralRules as unknown as { prototype: object }).prototype = PluralRulesImpl.prototype;
Object.defineProperty(PluralRulesImpl.prototype, "constructor", { value: PluralRules, writable: true, enumerable: false, configurable: true });
Object.defineProperty(PluralRulesImpl.prototype, Symbol.toStringTag, { value: "Intl.PluralRules", writable: false, enumerable: false, configurable: true });

// Intl.NumberFormat / PluralRules.supportedLocalesOf: en tags and the tags with number / plural data (else refused)
function supportedLocalesOf(name: string): Function {
  const f = function (locales?: unknown, options?: unknown): string[] {
    const tags = getCanonicalLocales(locales);
    if (options !== undefined) stringOption(optionsOf(options), "localeMatcher", ["lookup", "best fit"], "best fit", "Intl." + name + ".supportedLocalesOf");
    for (const t of tags) {
      if (t === "en" || t.startsWith("en-") || table(3).has(t) || table(4).has(t)) continue;
      __tsn2_unsupported("Intl." + name + '.supportedLocalesOf of the locale "' + t + '": only en data is shipped');
    }
    return tags;
  };
  Object.defineProperty(f, "name", { value: "supportedLocalesOf" });
  Object.defineProperty(f, "length", { value: 1 });
  return f;
}
Object.defineProperty(Intl, "PluralRules", { value: PluralRules, writable: true, enumerable: false, configurable: true });
Object.defineProperty(PluralRules, "supportedLocalesOf", { value: supportedLocalesOf("PluralRules"), writable: true, enumerable: false, configurable: true });
Object.defineProperty(Intl.NumberFormat as Function, "supportedLocalesOf", { value: supportedLocalesOf("NumberFormat"), writable: true, enumerable: false, configurable: true });
