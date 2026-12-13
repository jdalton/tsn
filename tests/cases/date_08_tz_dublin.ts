// tsn-env: TZ=Europe/Dublin
// Europe/Dublin: in system tzdata winter is a "negative DST" (tm_isdst=1), while ICU says the opposite; the timezone name must match Node
const ds = [new Date(2024, 0, 15, 12), new Date(2024, 6, 15, 12), new Date(2021, 2, 28, 0, 59), new Date(2021, 2, 28, 2, 0), new Date(2021, 9, 31, 1, 30), new Date(1990, 5, 1), new Date(2050, 0, 1), new Date(2050, 6, 1), new Date(1960, 6, 1), new Date(1960, 0, 1)];
for (const d of ds) console.log(d.getTime(), d.toString(), d.toTimeString(), d.getTimezoneOffset(), d.getHours());
console.log(Intl.DateTimeFormat().resolvedOptions().timeZone);
