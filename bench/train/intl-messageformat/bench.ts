// intl-messageformat: parse ICU messages (plural, select, selectordinal, number / date / time formats, nested
// arguments, tags) and format them with generated values in a fixed locale and time zone.
import { IntlMessageFormat } from "intl-messageformat";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const msgs = ["Hello {name}, you have {count, plural, =0 {no messages} one {# message} other {# messages}}.", "{gender, select, male {He} female {She} other {They}} sent {count, number} {count, plural, one {item} other {items}} to {name}.", "You finished {place, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}!", "Total: {price, number, ::currency/USD} ({ratio, number, percent})", "On {when, date, medium} at {when, time, short}: {text}", "{count, plural, offset:1 =0 {nobody} =1 {{name}} one {{name} and one other} other {{name} and # others}} liked this", "<b>{name}</b> has <i>{count, number, ::compact-short}</i> points '{escaped}' it''s", "{n, number, ::.00} / {n, number, ::scientific} / {n, number, integer}", "{a} {b} {c, select, x {{a, plural, one {1 a} other {# as}}} other {none}}", "{when, date, full} / {when, time, short}", "{count, plural, one {{gender, select, male {his item} other {their item}}} other {{gender, select, male {his items} other {their items}}}}", "{bad, plural, one {x}", "plain text only"];
// the date and time formats name the time zone, so the result does not depend on the machine's zone
const formats: any = { date: { medium: { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }, full: { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" } }, time: { short: { hour: "numeric", minute: "numeric", timeZone: "UTC" } } };
let h = 297, acc = 0, errs = 0; const cache: any = {};
for (let i = 0; i < 16000; i++) {
  const src = msgs[i % msgs.length], loc = ["en-US", "en-GB", "en"][i % 3]; let s = "";
  try { const mf = i % 4 == 0 ? new IntlMessageFormat(src, loc, formats, { ignoreTag: i % 8 == 0 }) : (cache[src + loc] ??= new IntlMessageFormat(src, loc, formats));
    const vals = { name: word(), count: i % 5 == 0 ? 0 : rnd(3000), gender: ["male", "female", "other"][rnd(3)], place: 1 + rnd(120), price: rnd(1e7) / 100, ratio: rnd(1000) / 1000, when: new Date(Date.UTC(2020 + rnd(6), rnd(12), 1 + rnd(28), rnd(24), rnd(60))), text: word(), n: rnd(1e9) / 1000, a: rnd(5), b: word(), c: rnd(2) ? "x" : "y", b2: 1, escaped: 1, bad: 1, b_: 0, i: (c: any) => "[" + c.join("") + "]", bTag: 0 } as any; vals.b = i % msgs.length == 6 ? ((c: any) => "*" + c.join("") + "*") : vals.b;
    const out = i % 13 == 4 ? src : mf.format(vals), parts = mf.formatToParts(i % 13 == 4 ? { ...vals, when: new Date(0) } : vals); s = (Array.isArray(out) ? out.join("") : out) + "|" + parts.length + ":" + mf.resolvedOptions().locale + ":" + mf.getAst().length; } catch (e: any) { errs++; s = "E" + (e.code ?? "") + ":" + String(e.message).slice(0, 60); }
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "errors", errs, "hash", h);
