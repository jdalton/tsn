#!/usr/bin/env node
// v2-intl-en.js — writes lib/node/internal/intl_en_tables.ts (the en data of Intl.NumberFormat's "unit" and "currency"
// styles, for ./intl.ts) and intl_rel_tables.ts (Intl.ListFormat and Intl.RelativeTimeFormat, for ./intl_rel.ts), read
// from Node's own output, as
// tab / newline separated strings (parsed on first use: a few string constants, not an object literal per entry).
// Every table is checked here against Node (the composition intl.ts does: pattern + the plural of the shown number);
// the script fails if a rule does not hold. Rerun with a new Node:
//   node tools/v2-intl-en.js lib/node/internal
"use strict";
const assert = (c, m) => { if (!c) { process.stderr.write("v2-intl-en: " + m + "\n"); process.exit(1); } };
const DISPLAYS = ["long", "short", "narrow"];
const NBSP = " ";
// en cardinal plural of a shown number: "one" when it is 1 without fraction digits (sign aside)
const one = (s) => s.replace(/^[-+]/, "") === "1";
const nfmt = (n, o = {}) => new Intl.NumberFormat("en", o).format(n);

// ---- units: unit → long one / other, short one / other, narrow one / other; then its "per" pattern long / short / narrow
const units = Intl.supportedValuesOf("unit");
const uf = (u, n, d, o = {}) => new Intl.NumberFormat("en", { style: "unit", unit: u, unitDisplay: d, ...o }).format(n);
const upat = {}, uper = {};
for (const u of units) {
  upat[u] = [];
  for (const d of DISPLAYS) {
    const p1 = uf(u, 1, d), p2 = uf(u, 2, d);
    assert(p1.split("1").length === 2 && p2.split("2").length === 2, "unit pattern " + u + " " + d);
    upat[u].push(p1.replace("1", "{0}"), p2.replace("2", "{0}"));
  }
  uper[u] = DISPLAYS.map((d) => uf("meter-per-" + u, 2, d).replace(uf("meter", 2, d), "{0}"));
  assert(uper[u].every((p) => p.includes("{0}")), "per pattern " + u);
}
const unitOf = (u, d, s) => upat[u][DISPLAYS.indexOf(d) * 2 + (one(s) ? 0 : 1)].replace("{0}", s);
const NUMS = [1, 2, -1, 0, -0, 1.5, -1234.5, 1234567.891, 0.0004, NaN, Infinity, -Infinity, 21, 101];
for (const u of units) for (const d of DISPLAYS) for (const n of NUMS) {
  for (const o of [{}, { minimumFractionDigits: 1 }, { signDisplay: "always" }]) {
    assert(unitOf(u, d, nfmt(n, o)) === uf(u, n, d, o), "unit " + u + " " + d + " " + n + " " + JSON.stringify(o) + ": " + uf(u, n, d, o));
  }
}
// X-per-Y: the per pattern of Y around X's pattern, except where CLDR has its own (exceptions listed with all six forms)
const pexc = [];
for (const x of units) for (const y of units) {
  const forms = [];
  let same = true;
  for (const d of DISPLAYS) for (const n of [1, 2]) {
    const want = uf(x + "-per-" + y, n, d);
    const got = uper[y][DISPLAYS.indexOf(d)].replace("{0}", unitOf(x, d, String(n)));
    forms.push(want.replace(String(n), "{0}"));
    assert(want.split(String(n)).length === 2, "per unit " + x + "-per-" + y);
    if (want !== got) same = false;
  }
  if (!same) pexc.push(x + "-per-" + y + "\t" + forms.join("\t"));
}

// ---- currencies: every well-formed code whose en data is not the default (2 digits, code as symbol and name)
const cf = (c, n, o = {}) => new Intl.NumberFormat("en", { style: "currency", currency: c, ...o }).format(n);
const curs = [];
const cur = {};
for (let a = 65; a < 91; a++) for (let b = 65; b < 91; b++) for (let c = 65; c < 91; c++) {
  const code = String.fromCharCode(a, b, c);
  const digits = new Intl.NumberFormat("en", { style: "currency", currency: code }).resolvedOptions().maximumFractionDigits;
  const z = nfmt(0, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const pre = (disp) => { const s = cf(code, 0, { currencyDisplay: disp }); assert(s.endsWith(z), "currency prefix " + code); return s.slice(0, s.length - z.length); };
  const name = (n) => { const s = cf(code, n, { currencyDisplay: "name", minimumFractionDigits: 0 }); assert(s.startsWith(n + " "), "currency name " + code); return s.slice(String(n).length + 1); };
  const row = [digits, pre("symbol"), pre("narrowSymbol"), name(1), name(2)];
  cur[code] = row;
  if (row[0] !== 2 || row[1] !== code + NBSP || row[2] !== code + NBSP || row[3] !== code || row[4] !== code) curs.push(code + "\t" + row.join("\t"));
  assert(pre("code") === code + NBSP, "currency code display " + code);
}
// the composition intl.ts does: sign, prefix, number | (prefix number) for accounting negatives | number name
const curOf = (code, n, o) => {
  const [digits, sym, nar, n1, nO] = cur[code];
  const disp = o.currencyDisplay || "symbol";
  const d = { minimumFractionDigits: digits, maximumFractionDigits: digits, signDisplay: o.signDisplay };
  for (const k of ["minimumFractionDigits", "maximumFractionDigits"]) if (o[k] !== undefined) d[k] = o[k];
  if (o.minimumFractionDigits !== undefined && o.maximumFractionDigits === undefined) d.maximumFractionDigits = Math.max(digits, o.minimumFractionDigits);
  if (o.maximumFractionDigits !== undefined && o.minimumFractionDigits === undefined) d.minimumFractionDigits = Math.min(digits, o.maximumFractionDigits);
  const s = nfmt(n, d);
  if (disp === "name") return s + " " + (one(s) ? n1 : nO);
  const p = disp === "code" ? code + NBSP : disp === "narrowSymbol" ? nar : sym;
  const sign = s[0] === "-" || s[0] === "+" ? s[0] : "";
  const body = sign ? s.slice(1) : s;
  // ICU's currency spacing: the NBSP after a symbol ending in a letter only before a digit (not before NaN / ∞);
  // accounting: a negative in parentheses, without its sign
  const digit = body.charCodeAt(0) >= 48 && body.charCodeAt(0) <= 57;
  const pp = p.endsWith(NBSP) && !digit ? p.slice(0, -1) : p;
  return sign === "-" && o.currencySign === "accounting" ? "(" + pp + body + ")" : sign + pp + body;
};
for (const code of Object.keys(cur)) {
  if (!(cur[code][0] !== 2 || ["USD", "EUR", "ABC"].includes(code) || code.charCodeAt(0) === 90)) continue;
  for (const n of NUMS) for (const disp of ["symbol", "narrowSymbol", "code", "name"]) for (const o of [{}, { currencySign: "accounting" }, { signDisplay: "always" }, { minimumFractionDigits: 0 }, { maximumFractionDigits: 0 }]) {
    const oo = { currencyDisplay: disp, ...o };
    assert(curOf(code, n, oo) === cf(code, n, oo), "currency " + code + " " + n + " " + JSON.stringify(oo) + ": " + cf(code, n, oo) + " vs " + curOf(code, n, oo));
  }
}

// en-GB's currency rows where they are not en's (symbol, narrow symbol, name one / other; the digits are the same); the
// composition above with them is checked against en-GB's own output
const cfGB = (c, n, o = {}) => new Intl.NumberFormat("en-GB", { style: "currency", currency: c, ...o }).format(n);
const cursGB = [];
const curEN = cur;
const curGB = {};
for (const code of Object.keys(curEN)) {
  const digits = new Intl.NumberFormat("en-GB", { style: "currency", currency: code }).resolvedOptions().maximumFractionDigits;
  assert(digits === curEN[code][0], "en-GB digits " + code);
  const z = nfmt(0, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const pre = (disp) => { const s = cfGB(code, 0, { currencyDisplay: disp }); assert(s.endsWith(z), "en-GB currency prefix " + code); return s.slice(0, s.length - z.length); };
  const name = (n) => { const s = cfGB(code, n, { currencyDisplay: "name", minimumFractionDigits: 0 }); assert(s.startsWith(n + " "), "en-GB currency name " + code); return s.slice(String(n).length + 1); };
  const row = [digits, pre("symbol"), pre("narrowSymbol"), name(1), name(2)];
  curGB[code] = row;
  if (row.join("\t") !== curEN[code].join("\t")) cursGB.push(code + "\t" + row.slice(1).join("\t"));
}
for (const code of Object.keys(curGB)) {
  if (!(cursGB.some((l) => l.startsWith(code + "\t")) || ["USD", "EUR", "GBP", "ABC"].includes(code))) continue;
  for (const n of NUMS) for (const disp of ["symbol", "narrowSymbol", "code", "name"]) for (const o of [{}, { currencySign: "accounting" }, { signDisplay: "always" }, { minimumFractionDigits: 0 }]) {
    const oo = { currencyDisplay: disp, ...o };
    cur[code] = curGB[code];
    const got = curOf(code, n, oo);
    cur[code] = curEN[code];
    assert(got === cfGB(code, n, oo), "en-GB currency " + code + " " + n + " " + JSON.stringify(oo) + ": " + cfGB(code, n, oo) + " vs " + got);
  }
}

// ---- ListFormat: type, style → two, start, middle, end ({0} {1})
const lists = [];
for (const t of ["conjunction", "disjunction", "unit"]) for (const st of DISPLAYS) {
  const lf = new Intl.ListFormat("en", { type: t, style: st });
  const two = lf.format(["{0}", "{1}"]);
  const three = lf.format(["{0}", "{1}", "{2}"]);
  const four = lf.format(["{0}", "{1}", "{2}", "{3}"]);
  const start = three.slice(0, three.indexOf("{1}")) + "{1}";
  const end = "{0}" + three.slice(three.indexOf("{1}") + 3).replace("{2}", "{1}");
  const middle = "{0}" + four.slice(four.indexOf("{1}") + 3, four.indexOf("{2}")) + "{1}";
  lists.push([t, st, two, start, middle, end].join("\t"));
  const apply = (xs) => {
    if (xs.length === 0) return "";
    if (xs.length === 1) return xs[0];
    if (xs.length === 2) return two.replace("{0}", xs[0]).replace("{1}", xs[1]);
    let r = end.replace("{0}", xs[xs.length - 2]).replace("{1}", xs[xs.length - 1]);
    for (let i = xs.length - 3; i > 0; i--) r = middle.replace("{0}", xs[i]).replace("{1}", r);
    return start.replace("{0}", xs[0]).replace("{1}", r);
  };
  for (let k = 0; k < 7; k++) {
    const xs = ["a", "bb", "c c", "d", "e", "f", "g"].slice(0, k);
    assert(apply(xs) === lf.format(xs), "list " + t + " " + st + " " + k);
  }
}

// ---- RelativeTimeFormat: unit, style → past one / other, future one / other, then (numeric "auto") -1, 0, 1 words
const rtu = ["year", "quarter", "month", "week", "day", "hour", "minute", "second"];
const rel_ = [];
for (const u of rtu) for (const st of DISPLAYS) {
  const a = new Intl.RelativeTimeFormat("en", { style: st });
  const w = new Intl.RelativeTimeFormat("en", { style: st, numeric: "auto" });
  const pat = (n) => a.format(n, u).replace(String(Math.abs(n)), "{0}");
  const word = (n) => { const s = w.format(n, u); return s === a.format(n, u) ? "" : s; };
  const row = [pat(-1), pat(-2), pat(1), pat(2), word(-1), word(0), word(1)];
  assert(word(-2) === "" && word(2) === "" && w.format(-0, u) === w.format(0, u), "relative words " + u);
  rel_.push([u, st, ...row].join("\t"));
  for (const n of NUMS) {
    if (!isFinite(n)) continue;
    const neg = n < 0 || Object.is(n, -0);
    const s = nfmt(Math.abs(n));
    const got = row[(neg ? 0 : 2) + (one(s) ? 0 : 1)].replace("{0}", s);
    assert(got === a.format(n, u), "relative " + u + " " + st + " " + n + ": " + a.format(n, u));
  }
}

// ---- number symbols and plural rules of other locales (Intl.NumberFormat decimal / percent, Intl.PluralRules) ----
// A locale's line: tag, decimal, group, minus, plus, NaN, minimum grouping digits, secondary group size (0: as the
// primary 3), percent prefix, percent suffix. intl.ts formats with en's digits (rounding is the same everywhere) without
// grouping and puts these in (numLocal below, its copy); every case of the grid is checked against Node.
const NUM_TAGS = ["en-GB", "en-AU", "en-CA", "en-IN", "de", "de-DE", "de-AT", "de-CH", "fr", "fr-FR", "fr-CA", "es", "es-ES", "es-MX",
  "it", "it-IT", "pt", "pt-BR", "pt-PT", "nl", "nl-NL", "pl", "pl-PL", "ru", "ru-RU", "uk", "uk-UA", "sv", "sv-SE", "tr", "tr-TR",
  "ja", "ja-JP", "zh", "zh-CN", "ko", "ko-KR"];
const numLines = [], numData = {};
for (const tag of NUM_TAGS) {
  const f = (n, o = {}) => new Intl.NumberFormat(tag, o).format(n);
  assert(new Intl.NumberFormat(tag).resolvedOptions().locale === tag && new Intl.NumberFormat(tag).resolvedOptions().numberingSystem === "latn", "locale " + tag);
  const parts = new Intl.NumberFormat(tag).formatToParts(-1234567.891);
  const sym = (t) => (parts.find((p) => p.type === t) || {}).value;
  const groups = parts.filter((p) => p.type === "integer").map((p) => p.value.length);
  const d = { dec: sym("decimal"), grp: sym("group"), minus: sym("minusSign"), plus: new Intl.NumberFormat(tag, { signDisplay: "always" }).formatToParts(1)[0].value,
    nan: f(NaN), min: f(1234).length === 4 ? 2 : 1, sec: groups.length > 2 && groups[1] !== 3 ? groups[1] : 0 };
  const pc = f(0.25, { style: "percent" });
  const pi = pc.indexOf("25");
  d.ppre = pc.slice(0, pi); d.psuf = pc.slice(pi + 2);
  numData[tag] = d;
  numLines.push([tag, d.dec, d.grp, d.minus, d.plus, d.nan, d.min, d.sec, d.ppre, d.psuf].join("\t"));
}
// the composition (lib/node/internal/intl.ts numLocal): en's ungrouped string → the locale's
const numLocal = (d, s, g, percent) => {
  let sign = "", b = s;
  if (b[0] === "-" || b[0] === "+") { sign = b[0] === "-" ? d.minus : d.plus; b = b.slice(1); }
  if (percent) b = b.slice(0, b.length - 1);
  if (b === "NaN") b = d.nan;
  else if (b !== "∞") {
    const dot = b.indexOf(".");
    let ip = dot < 0 ? b : b.slice(0, dot);
    const fp = dot < 0 ? "" : d.dec + b.slice(dot + 1);
    const min = g === "always" ? 1 : g === "min2" ? Math.max(2, d.min) : d.min;
    if (g !== "" && ip.length >= 3 + min) {
      let out = ip.slice(ip.length - 3);
      let rest = ip.slice(0, ip.length - 3);
      const sz = d.sec > 0 ? d.sec : 3;
      while (rest.length > sz) { out = rest.slice(rest.length - sz) + d.grp + out; rest = rest.slice(0, rest.length - sz); }
      ip = rest + d.grp + out;
    }
    b = ip + fp;
  }
  return percent ? sign + d.ppre + b + d.psuf : sign + b;
};
const NUMGRID = [0, -0, 1, -1, 0.5, 7, 12, 123, 1234, -1234, 12345, 123456, 1234567.891, -98765432.1, 1e21, 0.000123, NaN, Infinity, -Infinity, 1000000, 10000, 99999.995];
const NUMOPTS = [{}, { useGrouping: false }, { useGrouping: "always" }, { useGrouping: "min2" }, { useGrouping: true }, { maximumFractionDigits: 0 }, { minimumFractionDigits: 2 },
  { maximumSignificantDigits: 3 }, { signDisplay: "always" }, { signDisplay: "exceptZero" }, { signDisplay: "never" }, { signDisplay: "negative" }, { minimumIntegerDigits: 5 },
  { style: "percent" }, { style: "percent", maximumFractionDigits: 2, signDisplay: "always" }];
for (const tag of NUM_TAGS) for (const o of NUMOPTS) for (const n of NUMGRID) {
  const g = o.useGrouping === false ? "" : o.useGrouping === true ? "always" : o.useGrouping || "auto";
  const en = new Intl.NumberFormat("en", { ...o, useGrouping: false }).format(n);
  const want = new Intl.NumberFormat(tag, o).format(n);
  assert(numLocal(numData[tag], en, g, o.style === "percent") === want, "number " + tag + " " + JSON.stringify(o) + " " + n + ": " + want + " / " + numLocal(numData[tag], en, g, o.style === "percent"));
}
// plural rules: per language (or tag), cardinal then ordinal; a rule "cat:cond;cat:cond", cond = and-terms joined by "|",
// terms by "&", a term operand[%m](=|!=)list, the list of values and ranges a..b; operands n i v f t of the shown number
// (CLDR; e = 0: no compact notation). Checked against Node over integers and shown decimals.
const PLURALS = {
  en: ["one:i=1&v=0", "one:n%10=1&n%100!=11;two:n%10=2&n%100!=12;few:n%10=3&n%100!=13"],
  de: ["one:i=1&v=0", ""], nl: ["one:i=1&v=0", ""], sv: ["one:i=1&v=0", "one:n%10=1,2&n%100!=11,12"],
  it: ["one:i=1&v=0;many:i!=0&i%1000000=0&v=0", "many:n=11,8,80,800"],
  es: ["one:n=1;many:i!=0&i%1000000=0&v=0", ""], "pt-PT": ["one:i=1&v=0;many:i!=0&i%1000000=0&v=0", ""], pt: ["one:i=0..1;many:i!=0&i%1000000=0&v=0", ""],
  fr: ["one:i=0,1;many:i!=0&i%1000000=0&v=0", "one:n=1"],
  ru: ["one:v=0&i%10=1&i%100!=11;few:v=0&i%10=2..4&i%100!=12..14;many:v=0&i%10=0|v=0&i%10=5..9|v=0&i%100=11..14", ""],
  uk: ["one:v=0&i%10=1&i%100!=11;few:v=0&i%10=2..4&i%100!=12..14;many:v=0&i%10=0|v=0&i%10=5..9|v=0&i%100=11..14", "few:n%10=3&n%100!=13"],
  pl: ["one:i=1&v=0;few:v=0&i%10=2..4&i%100!=12..14;many:v=0&i!=1&i%10=0..1|v=0&i%10=5..9|v=0&i%100=12..14", ""],
  tr: ["one:n=1", ""], ja: ["", ""], zh: ["", ""], ko: ["", ""],
  // languages with plural rules only (their numbers are not in NUM_LOCALES)
  ar: ["zero:n=0;one:n=1;two:n=2;few:n%100=3..10;many:n%100=11..99", ""], he: ["one:i=1&v=0|i=0&v!=0;two:i=2&v=0", ""],
  cs: ["one:i=1&v=0;few:i=2..4&v=0;many:v!=0", ""],
};
// the evaluator (intl.ts pluralOf, its copy): s the shown number without sign, rules as above
const pluralOf = (rules, s) => {
  const dot = s.indexOf(".");
  const fs = dot < 0 ? "" : s.slice(dot + 1);
  const ops = { n: Number(s), i: Number(dot < 0 ? s : s.slice(0, dot)), v: fs.length, f: fs === "" ? 0 : Number(fs), t: fs.replace(/0+$/, "") === "" ? 0 : Number(fs.replace(/0+$/, "")) };
  if (rules === "") return "other";
  for (const r of rules.split(";")) {
    const c = r.indexOf(":");
    const ors = r.slice(c + 1).split("|");
    for (const and of ors) {
      let ok = true;
      for (const term of and.split("&")) {
        const ne = term.indexOf("!=");
        const at = ne >= 0 ? ne : term.indexOf("=");
        const lhs = term.slice(0, at);
        const pct = lhs.indexOf("%");
        let x = ops[lhs.slice(0, pct < 0 ? lhs.length : pct)];
        if (pct >= 0) x = x % Number(lhs.slice(pct + 1));
        let hit = false;
        for (const item of term.slice(at + (ne >= 0 ? 2 : 1)).split(",")) {
          const dd = item.indexOf("..");
          if (dd < 0 ? x === Number(item) : x >= Number(item.slice(0, dd)) && x <= Number(item.slice(dd + 2)) && x === Math.floor(x)) hit = true;
        }
        if (hit === (ne >= 0)) { ok = false; break; }
      }
      if (ok) return r.slice(0, c);
    }
  }
  return "other";
};
const pluralLines = [];
const PLURAL_TAGS = ["en", ...NUM_TAGS.filter((t) => !t.startsWith("en")), "ar", "he", "cs"];
const prGrid = [];
for (let k = 0; k <= 2200; k++) prGrid.push(k);
for (const k of [1000000, 2000000, 1e7, 1e9, 0.5, 1.5, 2.5, 1.25, 0.1, 21.3, 101.1]) prGrid.push(k);
for (const tag of PLURAL_TAGS) {
  const lang = tag.split("-")[0];
  const rules = PLURALS[tag] || PLURALS[lang];
  assert(rules, "plural rules of " + tag);
  for (const [ti, type] of ["cardinal", "ordinal"].entries()) {
    for (const o of [{}, { minimumFractionDigits: 1 }, { minimumFractionDigits: 2 }, { maximumFractionDigits: 0 }]) {
      const pr = new Intl.PluralRules(tag, { type, ...o });
      const nf = new Intl.NumberFormat("en", { useGrouping: false, ...o });
      for (const n of prGrid) {
        const got = pluralOf(rules[ti], nf.format(n)), want = pr.select(n);
        assert(got === want, "plural " + tag + " " + type + " " + JSON.stringify(o) + " " + n + ": " + want + " / " + got);
      }
    }
    if (tag === lang || PLURALS[tag]) {
      const cats = new Intl.PluralRules(tag, { type }).resolvedOptions().pluralCategories.join(",");
      if (ti === 0) pluralLines.push([tag, rules[0], rules[1], cats].join("\t")); else pluralLines[pluralLines.length - 1] += "\t" + cats;
    }
  }
}

const q = (s) => JSON.stringify(s);
const head = (f, what) => "// lib/node/internal/" + f + " — generated by tools/v2-intl-en.js (Node " + process.version + ", ICU " + process.versions.icu + "),\n" +
  "// do not edit by hand. en data for lib/node/internal/" + what + ": lines of tab-separated fields, {0} / {1} the number or items.\n";
let out = head("intl_en_tables.ts", "intl.ts");
out += "// unit: long one, long other, short one, short other, narrow one, narrow other, per-pattern long, short, narrow\n";
out += "export const UNITS = " + q(units.map((u) => [u, ...upat[u], ...uper[u]].join("\t")).join("\n")) + ";\n";
out += "// X-per-Y units whose patterns are not Y's per-pattern around X's (long one, other, short one, other, narrow one, other)\n";
out += "export const PER_UNITS = " + q(pexc.join("\n")) + ";\n";
out += "// currency: digits, symbol prefix, narrow symbol prefix, name (one), name (other); a code not listed: 2, code + NBSP, code + NBSP, code, code\n";
out += "export const CURRENCIES = " + q(curs.join("\n")) + ";\n";
out += "// en-GB's currency rows that are not en's: symbol prefix, narrow symbol prefix, name (one), name (other)\n";
out += "export const CURRENCIES_GB = " + q(cursGB.join("\n")) + ";\n";
out += "// number symbols of other locales: tag, decimal, group, minus, plus, NaN, minimum grouping digits, secondary group size (0: 3),\n// percent prefix, percent suffix\n";
out += "export const NUM_LOCALES = " + q(numLines.join("\n")) + ";\n";
out += "// plural rules by language (or tag): cardinal, ordinal (tools/v2-intl-en.js PLURALS), the categories of each as Node lists them\n";
out += "export const PLURAL_RULES = " + q(pluralLines.join("\n")) + ";\n";
let rel = head("intl_rel_tables.ts", "intl_rel.ts");
rel += "// list type, style: two, start, middle, end\n";
rel += "export const LISTS = " + q(lists.join("\n")) + ";\n";
rel += "// relative time unit, style: past one, past other, future one, future other, numeric auto words for -1, 0, 1 (empty: none)\n";
rel += "export const RELATIVE = " + q(rel_.join("\n")) + ";\n";
const dir = process.argv[2];
assert(dir, "usage: node tools/v2-intl-en.js lib/node/internal");
require("fs").writeFileSync(dir + "/intl_en_tables.ts", out);
require("fs").writeFileSync(dir + "/intl_rel_tables.ts", rel);
