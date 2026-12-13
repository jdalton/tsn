// Test named groups: use groups to extract the year, month, and day of a date, support several formats, and convert to the day of the year.
const iso = /^(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2})$/;
const us = /^(?<month>\d{1,2})\/(?<day>\d{1,2})\/(?<year>\d{4})$/;

function dayOfYear(y: number, m: number, d: number): number {
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let n = d;
  for (let i = 0; i < m - 1; i++) {
    n += days[i];
  }
  return n;
}

const inputs: string[] = ["2024-03-01", "3/1/2023", "12/31/2024", "2023-13-99", "not a date", "2000-02-29"];
for (const s of inputs) {
  const m = iso.exec(s) ?? us.exec(s);
  if (!m || !m.groups) {
    console.log(s, "-> no match");
    continue;
  }
  const y = Number(m.groups.year);
  const mo = Number(m.groups.month);
  const d = Number(m.groups.day);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) {
    console.log(s, "-> out of range", m.groups.month, m.groups.day);
    continue;
  }
  console.log(s, "->", y, mo, d, "day", dayOfYear(y, mo, d));
}

// Destructure groups.
const m2 = iso.exec("1999-12-31");
if (m2) {
  const { year, month, day } = m2.groups!;
  console.log(year + month + day, m2.groups!["year"], m2[1] === year);
}
// $<name> in the replacement string.
console.log("2024-03-01".replace(iso, "$<day>.$<month>.$<year>"));
console.log("2024-03-01".replace(iso, "$<nope>|$<year"));
// A regex with no named groups: groups is undefined.
const plain = /(\d+)/.exec("abc 42");
console.log(plain ? plain.groups === undefined : false, plain?.groups?.x);
// Optional named groups.
const ver = /^(?<major>\d+)(?:\.(?<minor>\d+))?$/.exec("7");
if (ver) {
  console.log(ver.groups!.major, ver.groups!.minor ?? "0", ver.groups!.minor === undefined);
}
