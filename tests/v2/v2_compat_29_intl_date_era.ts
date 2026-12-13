// Intl.DateTimeFormat's era option (en-US): luxon reads an instant's wall-clock fields in a zone from a formatter that asks
// for the era too (cron-parser, luxon). Every combination of date and time fields, three widths, years on both sides of 1.
export {};
function at(y: number, mo: number, d: number, h: number): Date { const t = new Date(Date.UTC(2000, mo, d, h, 7, 9)); t.setUTCFullYear(y); return t; }
const dates = [at(2026, 11, 10, 1), at(1, 0, 1, 0), at(0, 5, 15, 13), at(-100, 0, 5, 23), at(99, 6, 4, 12), at(-43, 2, 15, 9)];
const dtf = new Intl.DateTimeFormat("en-US", { hour12: false, timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", era: "short" });
for (const d of dates) console.log(dtf.format(d), "|", dtf.formatToParts(d).map(p => p.type + "=" + p.value).join(" "));
console.log(JSON.stringify(dtf.resolvedOptions()));
const opt = (name: string, vals: any[]) => vals.map(v => (v === undefined ? {} : { [name]: v }));
let n = 0, h = 7, skipped = 0;
function hash(s: string): void { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; }
for (const era of ["short", "long", "narrow"])
  for (const w of opt("weekday", [undefined, "long", "short", "narrow"]))
    for (const y of opt("year", [undefined, "numeric", "2-digit"]))
      for (const mo of opt("month", [undefined, "numeric", "2-digit", "short", "long", "narrow"]))
        for (const d of opt("day", [undefined, "numeric", "2-digit"]))
          for (const t of [{}, { hour: "numeric" }, { hour: "2-digit", minute: "2-digit" }, { hour: "numeric", minute: "2-digit", second: "2-digit", hour12: false }, { minute: "2-digit", second: "2-digit" }, { hour: "numeric", timeZoneName: "short" }] as any[]) {
            // (not the patterns put together by appending a field — "6/1 Thu", "Fri (month: J)", a day / month / weekday alone, a
            // year with only a day or a weekday: refused with an era)
            const plain = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...w, ...y, ...mo, ...d, ...t } as any).formatToParts(dates[0]);
            const dateParts = plain.filter(p => p.type === "weekday" || p.type === "year" || p.type === "month" || p.type === "day");
            const has = (type: string) => dateParts.some(p => p.type === type);
            const skeleton = dateParts.length === 0 || (dateParts.length === 1 && has("year")) || (has("month") && (has("year") || has("day")));
            if (!skeleton || plain.some(p => p.type === "literal" && p.value.includes("(")) || dateParts.findIndex(p => p.type === "weekday") > 0) { skipped++; continue; }
            const f = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", era, ...w, ...y, ...mo, ...d, ...t } as any);
            const line = f.format(dates[n % dates.length]) + " | " + f.formatToParts(dates[(n + 3) % dates.length]).map(p => p.type[0] + p.value).join("") + " | " + f.resolvedOptions().era;
            hash(line);
            if (n % 97 === 0) console.log(line);
            n++;
          }
console.log(n, skipped, h);
console.log(dates[3].toLocaleDateString("en-US", { era: "long", timeZone: "UTC" }), "|", dates[0].toLocaleString("en-US", { era: "short", timeZone: "UTC" }), "|", dates[2].toLocaleTimeString("en-US", { era: "narrow", timeZone: "UTC" }));
for (const o of [{ era: "medium" }, { era: "short", dateStyle: "long" }, { era: "short", timeStyle: "short" }] as any[]) {
  try { new Intl.DateTimeFormat("en-US", o); console.log("made"); } catch (e: any) { console.log(e.name, e.message); }
}
