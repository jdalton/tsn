// Intl.ListFormat and Intl.RelativeTimeFormat (en): loaded when a program's text names ListFormat / RelativeTimeFormat
// (src/nodelib.rs ON_DEMAND_BY), so their data stays out of the programs that only format numbers or dates; it replaces
// the placeholders of ./intl.ts. Patterns from ./intl_rel_tables.ts (tools/v2-intl-en.js, checked against Node there).
import { Intl, NumberFormatImpl, resolveLocale, optionsOf, stringOption, supportedLocalesOf } from "./intl.ts";
import { LISTS, RELATIVE } from "./intl_rel_tables.ts";

// tab-split rows; the first two fields make the key
function parseTable(text: string, keys: number): Map<string, string[]> {
  const m = new Map<string, string[]>();
  for (const line of text.split("\n")) {
    const f = line.split("\t");
    m.set(f[0] + "\t" + f[1], f.slice(keys));
  }
  return m;
}
// en cardinal plural of a number as shown: "one" when it is 1 without fraction digits (sign aside)
function shownOne(s: string): boolean {
  const c = s.charCodeAt(0);
  return (c === 45 || c === 43 ? s.slice(1) : s) === "1";
}

declare function __tsn2_unsupported(what: string): never;

const LIST = parseTable(LISTS, 2);
const REL = parseTable(RELATIVE, 2);

// ---- Intl.ListFormat (en): patterns for two items, the start, the middle and the end (./intl_en_tables.ts) ----
const LF = "Intl.ListFormat";
function listOf(list: unknown): string[] {
  const out: string[] = [];
  if (list === undefined) return out;
  if (list === null) throw new TypeError("object null is not iterable (cannot read property Symbol(Symbol.iterator))");
  for (const x of list as Iterable<unknown>) {
    if (typeof x !== "string") throw new TypeError("Iterable yielded " + (typeof x === "symbol" ? x.toString() : typeof x === "object" && x !== null ? "#<" + objectName(x) + ">" : String(x)) + " which is not a string");
    out.push(x);
  }
  return out;
}
function objectName(x: object): string {
  const c = (x as { constructor?: { name?: unknown } }).constructor;
  return c !== undefined && typeof c.name === "string" && c.name !== "" ? c.name : "Object";
}
// a pattern's pieces around {0} and {1}: [before, between, after]
function around(p: string): string[] {
  const a = p.indexOf("{0}"), b = p.indexOf("{1}");
  return [p.slice(0, a), p.slice(a + 3, b), p.slice(b + 3)];
}
class ListFormatImpl {
  __locale: string;
  __type: string;
  __style: string;
  constructor(locales: unknown, options: unknown) {
    this.__locale = resolveLocale(locales, LF);
    if (options !== undefined && (options === null || (typeof options !== "object" && typeof options !== "function"))) throw new TypeError("invalid_argument");
    const o = (options === undefined ? {} : options) as Record<string, unknown>;
    stringOption(o, "localeMatcher", ["lookup", "best fit"], "best fit", LF);
    this.__type = stringOption(o, "type", ["conjunction", "disjunction", "unit"], "conjunction", LF);
    this.__style = stringOption(o, "style", ["long", "short", "narrow"], "long", LF);
  }
  resolvedOptions(): Record<string, unknown> {
    return { locale: this.__locale, type: this.__type, style: this.__style };
  }
  format(list?: unknown): string {
    if (!(this instanceof ListFormatImpl)) throw new TypeError("Method Intl.ListFormat.prototype.format called on incompatible receiver " + String(this));
    let r = "";
    for (const x of listParts(this, listOf(list))) r += x.value;
    return r;
  }
  formatToParts(list?: unknown): { type: string; value: string }[] {
    if (!(this instanceof ListFormatImpl)) throw new TypeError("Method Intl.ListFormat.prototype.formatToParts called on incompatible receiver " + String(this));
    return listParts(this, listOf(list));
  }
}

// the parts: element, literal, element, ... (two items: the two-pattern; more: start, middles, end nested)
function listParts(lf: ListFormatImpl, xs: string[]): { type: string; value: string }[] {
  const parts: { type: string; value: string }[] = [];
  const n = xs.length;
  if (n === 0) return parts;
  if (n === 1) return [{ type: "element", value: xs[0] }];
  const p = LIST.get(lf.__type + "\t" + lf.__style)!;
  const lit = (v: string): void => { if (v !== "") parts.push({ type: "literal", value: v }); };
  if (n === 2) {
    const t = around(p[0]);
    lit(t[0]); parts.push({ type: "element", value: xs[0] }); lit(t[1]); parts.push({ type: "element", value: xs[1] }); lit(t[2]);
    return parts;
  }
  const st = around(p[1]), mid = around(p[2]), en = around(p[3]);
  lit(st[0]);
  parts.push({ type: "element", value: xs[0] });
  lit(st[1]);
  for (let i = 1; i < n - 2; i++) {
    lit(mid[0]); parts.push({ type: "element", value: xs[i] }); lit(mid[1]);
  }
  lit(en[0]); parts.push({ type: "element", value: xs[n - 2] }); lit(en[1]); parts.push({ type: "element", value: xs[n - 1] }); lit(en[2]);
  for (let i = 1; i < n - 2; i++) lit(mid[2]);
  lit(st[2]);
  return parts;
}

// ---- Intl.RelativeTimeFormat (en): "in {0} days" / "{0} days ago" by the plural of the shown number, numeric "auto"
// words (yesterday / today / tomorrow, last / this / next <unit>, now) when the shown number is 0 or 1 ----
const RT = "Intl.RelativeTimeFormat";
const RT_UNITS = ["year", "quarter", "month", "week", "day", "hour", "minute", "second"];
class RelativeTimeFormatImpl {
  __locale: string;
  __style: string;
  __numeric: string;
  __nf: NumberFormatImpl;
  constructor(locales: unknown, options: unknown) {
    this.__locale = resolveLocale(locales, RT);
    if (options === null) throw new TypeError("Intl.RelativeTimeFormat called on null or undefined");
    const o = optionsOf(options);
    stringOption(o, "localeMatcher", ["lookup", "best fit"], "best fit", RT);
    const ns = o.numberingSystem;
    if (ns !== undefined && String(ns) !== "latn") __tsn2_unsupported(RT + ' with numberingSystem "' + String(ns) + '" (only latn)');
    this.__style = stringOption(o, "style", ["long", "short", "narrow"], "long", RT);
    this.__numeric = stringOption(o, "numeric", ["always", "auto"], "always", RT);
    this.__nf = new NumberFormatImpl("en", undefined);
  }
  resolvedOptions(): Record<string, unknown> {
    return { locale: this.__locale, style: this.__style, numeric: this.__numeric, numberingSystem: "latn" };
  }
  format(value?: unknown, unit?: unknown): string {
    if (!(this instanceof RelativeTimeFormatImpl)) throw new TypeError("Method Intl.RelativeTimeFormat.prototype.format called on incompatible receiver " + String(this));
    const p = relPieces(this, value, unit, "format");
    return p[0] + p[1] + p[2];
  }
  // the number's parts (integer / group / decimal / fraction, with the unit) between the literals
  formatToParts(value?: unknown, unit?: unknown): Record<string, string>[] {
    if (!(this instanceof RelativeTimeFormatImpl)) throw new TypeError("Method Intl.RelativeTimeFormat.prototype.formatToParts called on incompatible receiver " + String(this));
    const p = relPieces(this, value, unit, "formatToParts");
    const parts: Record<string, string>[] = [];
    if (p[0] !== "") parts.push({ type: "literal", value: p[0] });
    if (p[1] !== "") {
      const s = p[1], u = p[3];
      const dot = s.indexOf(".");
      const int = dot < 0 ? s : s.slice(0, dot);
      const groups = int.split(",");
      for (let i = 0; i < groups.length; i++) {
        if (i > 0) parts.push({ type: "group", value: ",", unit: u });
        parts.push({ type: "integer", value: groups[i], unit: u });
      }
      if (dot >= 0) {
        parts.push({ type: "decimal", value: ".", unit: u });
        parts.push({ type: "fraction", value: s.slice(dot + 1), unit: u });
      }
    }
    if (p[2] !== "") parts.push({ type: "literal", value: p[2] });
    return parts;
  }
}
// [text before the number, the shown number ("" for a word), text after]
function relPieces(rf: RelativeTimeFormatImpl, value: unknown, unit: unknown, what: string): string[] {
  const x = Number(value);
  const u0 = String(unit);
  if (!isFinite(x)) throw new RangeError("Value need to be finite number for Intl.RelativeTimeFormat.prototype." + what + "()");
  const u = u0.length > 1 && u0.endsWith("s") && RT_UNITS.indexOf(u0.slice(0, -1)) >= 0 ? u0.slice(0, -1) : u0;
  if (RT_UNITS.indexOf(u) < 0) throw new RangeError("Invalid unit argument for Intl.RelativeTimeFormat.prototype." + what + "() '" + u0 + "'");
  const row = REL.get(u + "\t" + rf.__style)!;
  const neg = x < 0 || (x === 0 && 1 / x < 0);
  const s = rf.__nf.__format(Math.abs(x));
  if (rf.__numeric === "auto") {
    const w = s === "0" ? row[5] : s === "1" ? row[neg ? 4 : 6] : "";
    if (w !== "") return [w, "", ""];
  }
  const p = row[(neg ? 0 : 2) + (shownOne(s) ? 0 : 1)];
  const i = p.indexOf("{0}");
  return [p.slice(0, i), s, p.slice(i + 3), u];
}

function newOnlyCtor(name: string, make: (a: unknown, b: unknown) => object, proto: object): Function {
  const f = function (this: unknown, a?: unknown, b?: unknown): object {
    if (new.target === undefined) throw new TypeError("Constructor Intl." + name + " requires 'new'");
    return make(a, b);
  };
  Object.defineProperty(f, "name", { value: name });
  Object.defineProperty(f, "length", { value: 0 });
  (f as unknown as { prototype: object }).prototype = proto;
  Object.defineProperty(proto, "constructor", { value: f, writable: true, enumerable: false, configurable: true });
  Object.defineProperty(proto, Symbol.toStringTag, { value: "Intl." + name, writable: false, enumerable: false, configurable: true });
  return f;
}
const ListFormat = newOnlyCtor("ListFormat", (a, b) => new ListFormatImpl(a, b), ListFormatImpl.prototype);
const RelativeTimeFormat = newOnlyCtor("RelativeTimeFormat", (a, b) => new RelativeTimeFormatImpl(a, b), RelativeTimeFormatImpl.prototype);

for (const [k, v] of [["ListFormat", ListFormat], ["RelativeTimeFormat", RelativeTimeFormat]] as [string, Function][]) {
  Object.defineProperty(v, "supportedLocalesOf", { value: supportedLocalesOf(k), writable: true, enumerable: false, configurable: true });
  Object.defineProperty(Intl, k, { value: v, writable: true, enumerable: false, configurable: true });
}
