// Intl.DateTimeFormat / toLocale*String beyond en and en-US's gregorian dates, handed to ./datefmt.ts (setDateX): the
// locale en-GB (its tables: ./datefmt_en_gb.ts; 24-hour default, "Sept", "am" / "pm"; its era, iso8601 and zone names other
// than UTC's refused), the -u- keywords ca (gregory, iso8601) and hc (h12, h23), the calendar option, the iso8601 calendar
// for numeric fields. Loaded when a program's text names "en-GB", "iso8601" or one of those keywords (src/nodelib.rs
// ON_DEMAND_BY), so other programs (pi) do not carry it; without it these are refused, loudly.
import { DateFormat, fmtPat, setDateX } from "./datefmt.ts";

declare function __tsn2_unsupported(what: string): never;

// the -u-ca / -u-hc keywords ("" none) of the locale of format lf (the one being made)
let lca = "";
let lhc = "";
let lf: DateFormat | undefined = undefined;

// a locale other than en / en-US (l): en / en-US / en-GB with -u- keywords ca-gregory / ca-iso8601 / hc-h12 / hc-h23
function locale(f: DateFormat, l: string): void {
  const low = l.toLowerCase();
  const u = low.indexOf("-u-");
  const base = u < 0 ? low : low.slice(0, u);
  if (base !== "en-us" && base !== "en" && base !== "en-gb") return __tsn2_unsupported('date formatting for the locale "' + l + '" (only en / en-US / en-GB)');
  f.locale = base === "en" ? "en" : base === "en-gb" ? "en-GB" : "en-US";
  f.gb = base === "en-gb";
  if (f.gb && !gbLoaded) return __tsn2_unsupported('date formatting for the locale "' + l + '" reached without the name en-GB in the program text (its tables come with ./datefmt_en_gb.ts)');
  lca = "";
  lhc = "";
  lf = f;
  if (u >= 0) {
    const ks = low.slice(u + 3).split("-");
    for (let i = 0; i < ks.length; i += 2) {
      const k = ks[i];
      const v = i + 1 < ks.length ? ks[i + 1] : "";
      if (k === "ca" && (v === "gregory" || v === "iso8601") && lca === "") lca = v;
      else if (k === "hc" && (v === "h12" || v === "h23") && lhc === "") lhc = v;
      else return __tsn2_unsupported('date formatting for the locale "' + l + '" (of the -u- keywords only ca-gregory / ca-iso8601 and hc-h12 / hc-h23)');
    }
  }
  f.cyc = lhc === "h23" || (lhc === "" && f.gb) ? "H" : "h";
}
// ./datefmt_en_gb.ts loaded (its tables handed to ./datefmt.ts)
let gbLoaded = false;
export function gbTablesLoaded(): void {
  gbLoaded = true;
}

// the calendar (the option, else the locale's keyword), and the keywords the resolved locale keeps: those the options
// agree with (Node: en-u-hc-h23 with hour12 true resolves to en); cyc: the hour cycle letter the options chose
function resolve(f: DateFormat, cal: unknown, cyc: string, era: string): void {
  if (cal !== undefined && String(cal) !== "gregory" && String(cal) !== "iso8601") __tsn2_unsupported('Intl.DateTimeFormat with calendar "' + String(cal) + '" (only gregory, iso8601)');
  if (lf !== f) {
    // (a plain en / en-US never reaches locale(): no keywords)
    lca = "";
    lhc = "";
  }
  lf = undefined;
  f.cal = cal !== undefined ? String(cal) : lca !== "" ? lca : "gregory";
  let kw = "";
  if (lca !== "" && lca === f.cal) kw += "-ca-" + lca;
  if (lhc !== "" && lhc === (cyc === "H" ? "h23" : "h12")) kw += "-hc-" + lhc;
  if (kw !== "") f.locale += "-u" + kw;
  if (f.cal === "iso8601" && f.gb) __tsn2_unsupported("Intl.DateTimeFormat in the iso8601 calendar in en-GB");
  if (era !== "-" && f.gb) __tsn2_unsupported("Intl.DateTimeFormat with the era option in en-GB");
}

// the iso8601 calendar (as ICU 78's en has it, checked against Node 24): numeric dates as y-MM-dd, y-MM, MM-dd, y, M, d;
// the time as in gregory, behind ", "; the era's text is empty (" y-MM-dd" with one; BCE years show their ordinal). Text
// months, weekdays and the rarer combinations are refused.
function isoPat(dk: string, tk: string, era: string, z: string, time: boolean): string {
  const w = dk.charAt(0);
  const y = dk.charAt(1);
  const mo = dk.charAt(2);
  const d = dk.charAt(3);
  const Y = y === "2" ? "{Y2}" : "{Yn}";
  let date = "";
  let ok = w === "-" && (mo === "-" || mo === "2" || mo === "n");
  if (y !== "-" && mo !== "-" && d !== "-") date = Y + "-{M2}-{D2}";
  else if (y !== "-" && mo !== "-") date = Y + "-{M2}";
  else if (mo !== "-" && d !== "-") date = "{M2}-{D2}";
  else if (y !== "-" && d === "-") date = Y;
  else if (mo !== "-" && y === "-") date = mo === "2" ? "{M2}" : "{Mn}";
  else if (d !== "-" && y === "-") date = d === "2" ? "{D2}" : "{Dn}";
  else if (dk !== "----") ok = false;
  if (era !== "-") {
    const g = "{G" + era + "}";
    const full = y !== "-" && mo !== "-" && d !== "-";
    if (date === "") ok = ok && time; // "G, HH" (the era's empty text, then the time)
    else if (!(full || (!time && (mo === "-" ? d === "-" : d !== "-" && y === "-")))) ok = false; // G y-MM-dd [, time], G y, G MM-dd
    date = date === "" ? g : g + " " + date;
  }
  if (!ok || (z !== "-" && !time)) __tsn2_unsupported("Intl.DateTimeFormat in the iso8601 calendar with this combination of options (" + dk + era + ": only numeric dates)");
  if (!time) return date;
  const tp = fmtPat(2, tk);
  return date === "" ? tp : date + ", " + tp;
}

setDateX({ locale: locale, resolve: resolve, isoPat: isoPat });
