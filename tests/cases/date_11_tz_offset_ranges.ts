// tsn-env: TZ=Australia/Lord_Howe LANG=C
// Timezone offsets are recorded as "constant over an interval" (offsetAt in lib/classes/date.ts): read several dates in rotation, stepping across DST transitions by small and large steps,
// each step must match Node. Lord Howe's DST differs by only half an hour; read once on each side of the transition.
let h = 0;
function mix(d: Date): void {
  h = (h * 31 + d.getHours() * 60 + d.getMinutes() + d.getDate() * 7 + d.getTimezoneOffset()) % 1000000007;
}
const base = Date.UTC(2021, 0, 1);
// Four or more dates advancing in rotation: steps from 1 hour to 6 days
const steps = [3_600_000, 86_400_000 * 6, 1_800_000 * 5, 86_400_000 * 3 + 1234, 60_000 * 61, -86_400_000 * 5];
const cur = steps.map((_, i) => base + i * 86_400_000 * 400);
for (let i = 0; i < 3000; i++) {
  for (let k = 0; k < cur.length; k++) {
    mix(new Date(cur[k]));
    cur[k] += steps[k];
  }
}
console.log(h);
// Walk minute by minute near the transition points (DST ends 2021-04-03 15:00Z, begins 2021-10-02 15:30Z)
for (const at of [Date.UTC(2021, 3, 3, 15, 0), Date.UTC(2021, 9, 2, 15, 30)]) {
  const seen: string[] = [];
  for (let m = -3; m <= 3; m++) {
    const d = new Date(at + m * 60_000);
    seen.push(d.getHours() + ":" + d.getMinutes() + "/" + d.getTimezoneOffset());
  }
  console.log(seen.join(" "));
  // Walk again from back to front
  const back: number[] = [];
  for (let m = 3; m >= -3; m--) back.push(new Date(at + m * 60_000).getTimezoneOffset());
  console.log(back.join(","));
}
// Jump far away and come back
const far = [Date.UTC(1975, 5, 1), Date.UTC(2021, 0, 15), Date.UTC(1990, 11, 1), Date.UTC(2021, 6, 15), Date.UTC(2030, 2, 1), Date.UTC(2021, 0, 16)];
console.log(far.map((t) => new Date(t).getTimezoneOffset()).join(","));
console.log(far.map((t) => new Date(t).toString()).join("|"));
