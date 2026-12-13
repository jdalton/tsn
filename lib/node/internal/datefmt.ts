// Locale-aware date formatting (en-US): Intl.DateTimeFormat and Date.prototype.toLocale*String with locales / options
// (installed by ./intl.ts). Ported from v1's lib/classes/date.ts ("locale-aware formatting"): options follow ECMA-402's
// CreateDateTimeFormat / ToDateTimeOptions; patterns come from ./datefmt_tables.ts (v1's tables, reverse-engineered from
// Node 24's own output for every combination of the options below); named time zones are v1's verified table
// (rt/tsn2_date.h __tsn2_dtf_*).
// Refused (ERR_TSN_UNSUPPORTED, never formatted differently from Node): languages other than en / en-US (or formatting
// in a default language other than en-US; resolvedOptions().timeZone still resolves), dayPeriod, hourCycle h11 / h24,
// timeZoneName shortOffset / longOffset / shortGeneric / longGeneric, calendar / numberingSystem other than gregory /
// latn, time zones outside the verified table, zone names at instants the table does not vouch for; formatRange /
// formatRangeToParts.
// With ./datefmt_x.ts (loaded when the program text names "en-GB", "iso8601" or a -u-ca- / -u-hc- keyword: src/nodelib.rs
// ON_DEMAND_BY; pi does not): en-GB (its tables: ./datefmt_en_gb.ts), the keywords ca-gregory / ca-iso8601 / hc-h12 /
// hc-h23 and the iso8601 calendar for numeric fields; its hooks here are dfx, f.gb and f.cal.
import { DATE_PAT, DATE_JOIN, TIME_PAT, EXCEPT_PAT, STYLE_PAT } from "./datefmt_tables.ts";

declare function __tsn2_unsupported(what: string): never;
declare function __tsn2_icu_default_en_us(): boolean;
declare function __tsn2_dtf_find(name: string): number;
declare function __tsn2_dtf_offset_in(zone: number, sec: number): number;
declare function __tsn2_dtf_isdst_in(zone: number, sec: number): boolean;
declare function __tsn2_dtf_info(zone: number): string[];
declare function __tsn2_dtf_name_from_in(zone: number): number;

const MS_DAY = 86400000;
const DAY_NAMES: string[] = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES: string[] = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAY_LONG: string[] = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTH_LONG: string[] = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// days since 1970-01-01 → [year, month (0-based), day] (proleptic Gregorian)
function civil(days: number): number[] {
  const z = days + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const d = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const m = mp < 10 ? mp + 3 : mp - 9;
  return [yoe + era * 400 + (m <= 2 ? 1 : 0), m - 1, d];
}
function weekday(days: number): number {
  const w = (days + 4) % 7;
  return w < 0 ? w + 7 : w + 0;
}
function pad2(n: number): string {
  return n < 10 ? "0" + n : "" + n;
}
function pad3(n: number): string {
  return n < 10 ? "00" + n : n < 100 ? "0" + n : "" + n;
}

// ./datefmt_x.ts's part (setDateX): a locale other than en / en-US, the calendar and the keywords, iso8601's patterns;
// en-GB's five tables (./datefmt_en_gb.ts: setGbTables), used while a format of f.gb is made (fmtBase 5)
export type DateX = {
  locale: (f: DateFormat, l: string) => void;
  resolve: (f: DateFormat, cal: unknown, cyc: string, era: string) => void;
  isoPat: (dk: string, tk: string, era: string, z: string, time: boolean) => string;
};
let dfx: DateX | undefined = undefined;
export function setDateX(x: DateX): void {
  dfx = x;
}
let gbTables: string[] = [];
export function setGbTables(t: string[]): void {
  gbTables = t;
}
let fmtBase = 0;

let fmtTables: Map<string, string>[] = [];
// table i: 0 date part, 1 separator, 2 time part, 3 exceptions, 4 dateStyle / timeStyle (5.. en-GB's); split on first use
function fmtTable(i: number): Map<string, string> {
  if (fmtTables.length === 0) {
    for (const src of [DATE_PAT, DATE_JOIN, TIME_PAT, EXCEPT_PAT, STYLE_PAT].concat(gbTables)) {
      const m = new Map<string, string>();
      for (const line of src.split("\n")) {
        const tab = line.indexOf("\t");
        m.set(line.slice(0, tab), line.slice(tab + 1));
      }
      fmtTables.push(m);
    }
  }
  return fmtTables[fmtBase + i];
}
export function fmtPat(table: number, key: string): string {
  const p = fmtTable(table).get(key);
  if (p === undefined) return __tsn2_unsupported("Intl.DateTimeFormat with this combination of options (" + key + ": not in the pattern tables)");
  return p;
}

// a string option → one key character ("-" when absent); an unknown value is Node's RangeError
function optChar(o: Record<string, unknown>, prop: string, names: string[], chars: string): string {
  const v = o[prop];
  if (v === undefined) return "-";
  const s = String(v);
  for (let i = 0; i < names.length; i++) if (names[i] === s) return chars.charAt(i);
  throw new RangeError("Value " + s + " out of range for Intl.DateTimeFormat options property " + prop);
}
const NUM2: string[] = ["2-digit", "numeric"];
const STYLES: string[] = ["full", "long", "medium", "short"];

function fmtLocale(f: DateFormat, locales: unknown): string {
  let l: unknown = locales;
  if (Array.isArray(l)) {
    if (l.length === 0) l = undefined;
    else if (l.length === 1) l = l[0];
    else return __tsn2_unsupported("date formatting with a list of several locales");
  }
  if (l === undefined) {
    if (!__tsn2_icu_default_en_us()) f.unsupportedDefaultLocale = true;
    return "en-US";
  }
  if (typeof l !== "string") return __tsn2_unsupported("date formatting with a locale that is not a string");
  const low = l.toLowerCase();
  if (low === "en-us") return "en-US";
  if (low === "en") return "en";
  if (dfx !== undefined) {
    dfx.locale(f, l);
    return f.locale;
  }
  return __tsn2_unsupported('date formatting for the locale "' + l + '" (only en / en-US)');
}

// one resolved format: an Intl.DateTimeFormat keeps one, toLocale*String makes one per call
export class DateFormat {
  locale = "en-US";
  unsupportedDefaultLocale = false;
  gb = false; // en-GB (./datefmt_x.ts): its tables, "Sept", "am" / "pm"
  cal = "gregory"; // or iso8601 (./datefmt_x.ts)
  cyc = "h"; // the locale's default hour cycle letter
  zone = -1; // -1 the local zone, else an index in the verified table
  info: string[] = []; // __tsn2_dtf_info, fetched on first use
  // the pattern; format() writes am/pm after a plain space where formatToParts keeps U+202F (as V8)
  pat = "";
  patFmt = "";
  dateStyle = "";
  timeStyle = "";
  hourCycle = "";
  weekday = "";
  era = "";
  year = "";
  month = "";
  day = "";
  hour = "";
  minute = "";
  second = "";
  fsd = 0;
  tzn = "";

  __info(): string[] {
    if (this.info.length === 0) {
      this.info = __tsn2_dtf_info(this.zone);
      if (this.info.length < 5) __tsn2_unsupported("date formatting in the local time zone (TZ / /etc/localtime is not in the verified time zone table)");
    }
    return this.info;
  }
  __zoneId(): string {
    return this.__info()[0];
  }
  // resolvedOptions fields read back from the pattern, as V8 does (ICU letters, literal text included)
  __resolve(reqHour: boolean): void {
    const p = icuPattern(this.pat);
    this.weekday = firstSub(p, ["EEEEE", "EEEE", "EEE"], ["narrow", "long", "short"]);
    this.era = firstSub(p, ["GGGGG", "GGGG", "G"], ["narrow", "long", "short"]);
    this.year = firstSub(p, ["yy", "y"], NUM2);
    this.month = firstSub(p, ["MMMMM", "MMMM", "MMM", "MM", "M"], ["narrow", "long", "short", "2-digit", "numeric"]);
    this.day = firstSub(p, ["dd", "d"], NUM2);
    this.hour = firstSub(p, ["HH", "H", "hh", "h"], ["2-digit", "numeric", "2-digit", "numeric"]);
    this.minute = firstSub(p, ["mm", "m"], NUM2);
    this.second = firstSub(p, ["ss", "s"], NUM2);
    const fs = firstSub(p, ["SSS", "SS", "S"], ["3", "2", "1"]);
    this.fsd = fs === "" ? 0 : fs === "1" ? 1 : fs === "2" ? 2 : 3;
    this.hourCycle = reqHour ? firstSub(p, ["H", "h"], ["h23", "h12"]) : "";
    this.tzn = firstSub(p, ["zzzz", "z"], ["long", "short"]);
  }
}
function firstSub(p: string, subs: string[], vals: string[]): string {
  for (let i = 0; i < subs.length; i++) if (p.indexOf(subs[i]) >= 0) return vals[i];
  return "";
}
// a table pattern in ICU letters (fields become letters, literal text stays)
function icuPattern(pat: string): string {
  let out = "";
  let i = 0;
  while (i < pat.length) {
    const open = pat.indexOf("{", i);
    if (open < 0) {
      out += pat.slice(i);
      break;
    }
    out += pat.slice(i, open);
    const close = pat.indexOf("}", open);
    const t = pat.slice(open + 1, close);
    const a = t.charAt(0);
    const b = t.length > 1 ? t.charAt(1) : "";
    const two = b === "2";
    if (a === "W") out += b === "l" ? "EEEE" : b === "s" ? "EEE" : "EEEEE";
    else if (a === "Y") out += two ? "yy" : "y";
    else if (a === "M") out += b === "n" ? "M" : two ? "MM" : b === "s" ? "MMM" : b === "l" ? "MMMM" : "MMMMM";
    else if (a === "D") out += two ? "dd" : "d";
    else if (a === "h") out += two ? "hh" : "h";
    else if (a === "H") out += two ? "HH" : "H";
    else if (a === "m") out += two ? "mm" : "m";
    else if (a === "s") out += two ? "ss" : "s";
    else if (a === "f") out += b === "1" ? "S" : b === "2" ? "SS" : "SSS";
    else if (a === "a") out += "a";
    else if (a === "G") out += b === "l" ? "GGGG" : b === "s" ? "G" : "GGGGG";
    else out += b === "l" ? "zzzz" : "z";
    i = close + 1;
  }
  return out;
}

// required: 0 any, 1 date, 2 time; defaults: 1 date, 2 time, 3 both (ECMA-402 ToDateTimeOptions)
export function makeDateFormat(locales: unknown, options: unknown, required: number, defaults: number): DateFormat {
  const f = new DateFormat();
  f.locale = fmtLocale(f, locales);
  fmtBase = f.gb ? 5 : 0;
  if (options === null) throw new TypeError("Cannot convert undefined or null to object");
  const o: Record<string, unknown> = typeof options === "object" ? (options as Record<string, unknown>) : {};
  let cyc = f.cyc;
  const cal = o.calendar;
  if (cal !== undefined && String(cal) !== "gregory" && dfx === undefined) __tsn2_unsupported('Intl.DateTimeFormat with calendar "' + String(cal) + '" (only gregory)');
  const ns = o.numberingSystem;
  if (ns !== undefined && String(ns) !== "latn") __tsn2_unsupported('Intl.DateTimeFormat with numberingSystem "' + String(ns) + '" (only latn)');
  const hour12 = o.hour12;
  const hc = o.hourCycle;
  if (hc !== undefined) {
    const s = String(hc);
    if (s !== "h11" && s !== "h12" && s !== "h23" && s !== "h24") throw new RangeError("Value " + s + " out of range for Intl.DateTimeFormat options property hourCycle");
    if (s !== "h12" && s !== "h23") __tsn2_unsupported('Intl.DateTimeFormat with hourCycle "' + s + '" (only h12, h23)');
    cyc = s === "h23" ? "H" : "h";
  }
  if (hour12 !== undefined) cyc = hour12 ? "h" : "H";
  const tzv = o.timeZone;
  const w = optChar(o, "weekday", ["narrow", "short", "long"], "nsl");
  const era = optChar(o, "era", ["narrow", "short", "long"], "nsl");
  if (dfx !== undefined) dfx.resolve(f, cal, cyc, era);
  const y0 = optChar(o, "year", NUM2, "2n");
  const mo0 = optChar(o, "month", ["2-digit", "numeric", "narrow", "short", "long"], "2nxsl");
  const d0 = optChar(o, "day", NUM2, "2n");
  if (o.dayPeriod !== undefined) __tsn2_unsupported("Intl.DateTimeFormat with the dayPeriod option");
  const h0 = optChar(o, "hour", NUM2, "2n");
  const mi0 = optChar(o, "minute", NUM2, "2n");
  const s0 = optChar(o, "second", NUM2, "2n");
  let fs = "-";
  const fv = o.fractionalSecondDigits;
  if (fv !== undefined) {
    const n = Number(fv);
    if (!(n >= 1 && n <= 3)) throw new RangeError("fractionalSecondDigits value is out of range.");
    fs = "" + Math.floor(n);
  }
  const zn = o.timeZoneName;
  if (zn !== undefined) {
    const s = String(zn);
    if (s === "shortOffset" || s === "longOffset" || s === "shortGeneric" || s === "longGeneric") __tsn2_unsupported('Intl.DateTimeFormat with timeZoneName "' + s + '" (only short, long)');
  }
  const z = optChar(o, "timeZoneName", ["short", "long"], "sl");
  const ds = optChar(o, "dateStyle", STYLES, "flms");
  const ts = optChar(o, "timeStyle", STYLES, "flms");
  if (tzv !== undefined) {
    const tz = String(tzv);
    const zi = __tsn2_dtf_find(tz);
    if (zi < 0) __tsn2_unsupported('date formatting in the time zone "' + tz + '" (not in the verified time zone table)');
    f.zone = zi;
  }
  if (ds !== "-" || ts !== "-") {
    if (f.cal !== "gregory") __tsn2_unsupported("Intl.DateTimeFormat with dateStyle / timeStyle in the " + f.cal + " calendar");
    if (required === 1 && ts !== "-") throw new TypeError("Invalid option : timeStyle");
    if (required === 2 && ds !== "-") throw new TypeError("Invalid option : dateStyle");
    if (w + era + y0 + mo0 + d0 + h0 + mi0 + s0 + fs + z !== "----------") throw new TypeError("Invalid option : option");
    f.pat = fmtPat(4, ds + ts + cyc);
    f.patFmt = f.pat.split(" ").join(" ");
    if (ds !== "-") f.dateStyle = STYLES[optIndex(ds)];
    if (ts !== "-") {
      f.timeStyle = STYLES[optIndex(ts)];
      f.hourCycle = cyc === "h" ? "h12" : "h23";
    }
    return f;
  }
  let y = y0, mo = mo0, d = d0, h = h0, mi = mi0, s = s0;
  let need = true;
  if (required !== 2 && w + y + mo + d !== "----") need = false;
  if (required !== 1 && h + mi + s + fs !== "----") need = false;
  if (need && (defaults & 1) !== 0) {
    y = "n";
    mo = "n";
    d = "n";
  }
  if (need && (defaults & 2) !== 0) {
    h = "n";
    mi = "n";
    s = "n";
  }
  const dk = w + y + mo + d;
  const tk = h + mi + s + fs + cyc + z;
  if (f.cal !== "gregory") {
    f.pat = dfx!.isoPat(dk, tk, era, z, h + mi + s + fs !== "----");
    f.patFmt = f.pat.split("\u202f").join(" ");
    f.__resolve(h !== "-");
    return f;
  }
  const exc = fmtTable(3).get(dk + tk);
  if (exc !== undefined) f.pat = exc;
  else if (dk === "----") f.pat = fmtPat(2, tk);
  else if (tk.slice(0, 4) === "----") f.pat = z === "-" ? fmtPat(0, dk) : fmtPat(0, dk) + fmtPat(1, dk) + "{z" + z + "}";
  else f.pat = fmtPat(0, dk) + fmtPat(1, dk) + fmtPat(2, tk);
  if (era !== "-") f.pat = withEra(f.pat, era);
  f.patFmt = f.pat.split(" ").join(" ");
  f.__resolve(h !== "-");
  return f;
}
// the era (en-US): behind the last date field, as CLDR's patterns with G have it ("M/d/y G", "MMM d, y G", "MMMM d G");
// in front of a pattern of time fields only ("G, h a").
// Refused: the patterns ICU puts together by appending a field to another pattern — a weekday behind the other fields
// ("6/1 Thu"), "Fri (month: J)", and date fields that are no skeleton of their own (a day, a month or a weekday alone, a
// year with only a day or a weekday): the era goes elsewhere there.
function withEra(pat: string, era: string): string {
  let last = -1;
  let i = 0;
  let nth = 0;
  let has = "";
  let odd = pat.indexOf("(") >= 0;
  while (true) {
    const open = pat.indexOf("{", i);
    if (open < 0) break;
    const a = pat.charAt(open + 1);
    i = pat.indexOf("}", open) + 1;
    if (a === "W" || a === "Y" || a === "M" || a === "D") {
      if (a === "W" && nth > 0) odd = true;
      if (has.indexOf(a) < 0) has += a;
      last = i;
      nth++;
    }
  }
  const g = "{G" + era + "}";
  if (last < 0) return g + ", " + pat;
  const month = has.indexOf("M") >= 0;
  if (odd || !(has === "Y" || (month && (has.indexOf("Y") >= 0 || has.indexOf("D") >= 0)))) __tsn2_unsupported("Intl.DateTimeFormat with the era option and this combination of date fields");
  return pat.slice(0, last) + " " + g + pat.slice(last);
}
function optIndex(c: string): number {
  return c === "f" ? 0 : c === "l" ? 1 : c === "m" ? 2 : 3;
}

export function checkDateLocale(f: DateFormat): void {
  if (f.unsupportedDefaultLocale) __tsn2_unsupported("date formatting in a default language other than en-US (LC_ALL / LC_MESSAGES / LANG)");
}

// instant t (valid) in format f; parts, when given, receives each piece's type and text (formatToParts)
export function formatDate(f: DateFormat, t: number, parts: string[] | null): string {
  checkDateLocale(f);
  const off = __tsn2_dtf_offset_in(f.zone, Math.floor(t / 1000)) * 1000;
  const l = t + off;
  const days = Math.floor(l / MS_DAY);
  const inDay = l - days * MS_DAY;
  const c = civil(days);
  const y = c[0];
  const mo = c[1];
  const d = c[2];
  const wd = weekday(days);
  const h = Math.floor(inDay / 3600000);
  const mi = Math.floor(inDay / 60000) % 60;
  const s = Math.floor(inDay / 1000) % 60;
  const ms = inDay % 1000;
  const p = parts === null ? f.patFmt : f.pat;
  let out = "";
  let i = 0;
  while (i < p.length) {
    const open = p.indexOf("{", i);
    const litEnd = open < 0 ? p.length : open;
    if (litEnd > i) {
      const lit = p.slice(i, litEnd);
      out += lit;
      if (parts !== null) parts.push("literal", lit);
    }
    if (open < 0) break;
    const a = p.charAt(open + 1);
    const b = p.charAt(open + 2);
    let type = "";
    let v = "";
    if (a === "W") {
      type = "weekday";
      v = b === "l" ? WEEKDAY_LONG[wd] : b === "s" ? DAY_NAMES[wd] : WEEKDAY_LONG[wd].charAt(0);
    } else if (a === "Y") {
      type = "year";
      const yoe = y > 0 ? y : 1 - y; // BCE: the ordinal year, no era
      v = b === "2" ? pad2(yoe % 100) : "" + yoe;
    } else if (a === "M") {
      type = "month";
      v = b === "n" ? "" + (mo + 1) : b === "2" ? pad2(mo + 1) : b === "l" ? MONTH_LONG[mo] : b === "s" ? (f.gb && mo === 8 ? "Sept" : MONTH_NAMES[mo]) : MONTH_LONG[mo].charAt(0);
    } else if (a === "D") {
      type = "day";
      v = b === "2" ? pad2(d) : "" + d;
    } else if (a === "h" || a === "H") {
      type = "hour";
      const hv = a === "H" ? h : h % 12 === 0 ? 12 : h % 12;
      v = b === "2" ? pad2(hv) : "" + hv;
    } else if (a === "m") {
      type = "minute";
      v = b === "2" ? pad2(mi) : "" + mi;
    } else if (a === "s") {
      type = "second";
      v = b === "2" ? pad2(s) : "" + s;
    } else if (a === "f") {
      type = "fractionalSecond";
      v = b === "1" ? "" + Math.floor(ms / 100) : b === "2" ? pad2(Math.floor(ms / 10)) : pad3(ms);
    } else if (a === "a") {
      type = "dayPeriod";
      v = f.gb ? (h < 12 ? "am" : "pm") : h < 12 ? "AM" : "PM";
    } else if (a === "G" && f.cal !== "gregory") {
      i = p.indexOf("}", open) + 1; // iso8601: no era text, no part
      continue;
    } else if (a === "G") {
      type = "era";
      v = y > 0 ? (b === "l" ? "Anno Domini" : b === "s" ? "AD" : "A") : b === "l" ? "Before Christ" : b === "s" ? "BC" : "B";
    } else {
      type = "timeZoneName";
      v = fmtZoneName(f, t, b === "l");
    }
    out += v;
    if (parts !== null) parts.push(type, v);
    i = p.indexOf("}", open) + 1;
  }
  return out;
}

// timeZoneName long / short: chosen by whether the instant itself is DST (ICU's rule, unlike toString's)
function fmtZoneName(f: DateFormat, t: number, long: boolean): string {
  const info = f.__info();
  if (f.gb && info[0] !== "UTC") __tsn2_unsupported("the name of the time zone " + info[0] + " in en-GB (only UTC's)");
  const sec = Math.floor(t / 1000);
  // after year 10000 ICU writes names like "GMT-05:00", not in the table
  if (sec < __tsn2_dtf_name_from_in(f.zone) || sec >= 253402300800) __tsn2_unsupported("the name of the time zone " + info[0] + " at this instant (not verified against Node)");
  const dst = __tsn2_dtf_isdst_in(f.zone, sec);
  const name = info[(dst ? 2 : 1) + (long ? 0 : 2)];
  if (name.length === 0) __tsn2_unsupported("the daylight saving time name of the time zone " + info[0]);
  return name;
}

// the x of format(x): now when absent, a Date's time, else ToNumber; an invalid time is Node's RangeError
export function timeOf(date: unknown): number {
  let t = 0;
  if (date === undefined) t = Date.now();
  else if (date instanceof Date) t = date.getTime();
  else t = Number(date);
  if (!(t >= -8.64e15 && t <= 8.64e15)) throw new RangeError("Invalid time value");
  return Math.trunc(t) + 0;
}

// resolvedOptions (field order as Node's; absent fields left out)
export function resolvedDateOptions(f: DateFormat): Record<string, unknown> {
  const r: Record<string, unknown> = { locale: f.locale, calendar: f.cal, numberingSystem: "latn", timeZone: f.__zoneId() };
  if (f.hourCycle !== "") {
    r.hourCycle = f.hourCycle;
    r.hour12 = f.hourCycle === "h12";
  }
  if (f.weekday !== "") r.weekday = f.weekday;
  if (f.era !== "") r.era = f.era;
  if (f.year !== "") r.year = f.year;
  if (f.month !== "") r.month = f.month;
  if (f.day !== "") r.day = f.day;
  if (f.hour !== "") r.hour = f.hour;
  if (f.minute !== "") r.minute = f.minute;
  if (f.second !== "") r.second = f.second;
  if (f.fsd !== 0) r.fractionalSecondDigits = f.fsd;
  if (f.tzn !== "") r.timeZoneName = f.tzn;
  if (f.dateStyle !== "") r.dateStyle = f.dateStyle;
  if (f.timeStyle !== "") r.timeStyle = f.timeStyle;
  return r;
}
