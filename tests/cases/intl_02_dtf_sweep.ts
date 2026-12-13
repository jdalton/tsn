// tsn-env: TZ=Europe/Paris
// A broad sweep of option combinations: date fields x time fields x hour cycle x time-zone names, several instants, format and formatToParts, resolvedOptions (the format table is checked entirely against it).
// Time-zone options used in turn: local, UTC, and several others (names are case-insensitive, ICU's old names).
type Txt = "long" | "short" | "narrow" | undefined;
type Num = "numeric" | "2-digit" | undefined;
type Mon = "numeric" | "2-digit" | "long" | "short" | "narrow" | undefined;
const W: Txt[] = [undefined, "long", "short", "narrow"];
const Y: Num[] = [undefined, "numeric", "2-digit"];
const M: Mon[] = [undefined, "numeric", "2-digit", "long", "short", "narrow"];
const N: Num[] = [undefined, "numeric", "2-digit"];
const H12: (boolean | undefined)[] = [undefined, true, false];
const F: (1 | 2 | 3 | undefined)[] = [undefined, 1, 2, 3];
const Z: ("short" | "long" | undefined)[] = [undefined, "short", "long"];
const times: number[] = [0, Date.UTC(2024, 6, 4, 23, 59, 7, 89), Date.UTC(1999, 11, 31, 12, 0, 0, 5), Date.UTC(2031, 2, 9, 7, 30, 0, 999), 2.1e11, 4102444800000 + 15e9];
const zones: (string | undefined)[] = [undefined, "UTC", "Asia/Shanghai", "america/new_york", "Asia/Calcutta", "Pacific/Auckland", "America/Sao_Paulo"];
let n = 0;
let acc = 0;
for (let wi = 0; wi < W.length; wi++) for (let yi = 0; yi < Y.length; yi++) for (let mi = 0; mi < M.length; mi++) for (let di = 0; di < N.length; di++) {
  for (let hi = 0; hi < N.length; hi++) for (let ni = 0; ni < N.length; ni++) for (let si = 0; si < N.length; si++) for (let ci = 0; ci < H12.length; ci++) {
    // Only a subset of the time half is taken (the full set is too much): fractional seconds and time-zone names alternate
    const k = wi + yi + mi + di + hi + ni + si + ci;
    const fsd = F[k % 4];
    const tzn = Z[(k >> 1) % 3];
    const o: Intl.DateTimeFormatOptions = { weekday: W[wi], year: Y[yi], month: M[mi], day: N[di], hour: N[hi], minute: N[ni], second: N[si], hour12: H12[ci], fractionalSecondDigits: fsd, timeZoneName: tzn, timeZone: zones[k % zones.length] };
    const f = new Intl.DateTimeFormat("en-US", o);
    const t = times[n % times.length];
    const s = f.format(t);
    n++;
    if (n % 97 === 0) {
      const parts = f.formatToParts(t);
      let ps = "";
      for (const p of parts) ps += p.type + "=" + p.value + ";";
      const r = f.resolvedOptions();
      console.log(s, "|", ps, "|", r.timeZone, r.hourCycle, r.hour12, r.weekday, r.year, r.month, r.day, r.hour, r.minute, r.second, r.fractionalSecondDigits, r.timeZoneName);
    } else if (n % 5 === 0) console.log(s);
    acc += s.length;
  }
}
console.log(n, acc);
