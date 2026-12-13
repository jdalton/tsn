// tsn-env: TZ=Asia/Kolkata
// toLocaleString / toLocaleDateString / toLocaleTimeString with locale and options: fill in whichever fields are missing (ECMA-402's ToDateTimeOptions)
const ds = [new Date(Date.UTC(2024, 1, 29, 18, 30, 0, 0)), new Date(2001, 8, 9, 1, 46, 40, 7), new Date(1e14), new Date(NaN)];
for (const d of ds) {
  console.log(d.toLocaleString("en-US"), "|", d.toLocaleDateString("en-US"), "|", d.toLocaleTimeString("en-US"));
  console.log(d.toLocaleString(undefined, { month: "long" }), "|", d.toLocaleDateString(undefined, { hour: "numeric" }), "|", d.toLocaleTimeString("en-US", { month: "short" }));
  console.log(d.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" }));
  console.log(d.toLocaleDateString("en-US", { year: "numeric", month: "2-digit", day: "2-digit" }), d.toLocaleDateString("en", { month: "short", day: "numeric" }));
  console.log(d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }), d.toLocaleTimeString(undefined, { hour12: false }));
  console.log(d.toLocaleString("en-US", { timeZone: "UTC" }), "|", d.toLocaleString("en-US", { timeZone: "America/Los_Angeles", timeZoneName: "short" }));
  console.log(d.toLocaleString("en-US", { dateStyle: "full", timeStyle: "long" }), "|", d.toLocaleTimeString("en-US", { timeStyle: "short" }), "|", d.toLocaleDateString("en-US", { dateStyle: "medium" }));
  console.log(d.toLocaleString("en-US", { timeZone: "Europe/London", timeZoneName: "long", hour: "numeric" }), "|", d.toLocaleString("en-US", { timeZone: "asia/tokyo", month: "narrow", weekday: "narrow" }));
}
// Years before the common era (without a timezone name): en-US writes only the year number
const old = new Date(-5, 0, 1);
console.log(old.toLocaleString("en-US"), old.toLocaleDateString("en-US", { year: "numeric", month: "short" }), old.toLocaleDateString("en-US", { dateStyle: "full" }));
