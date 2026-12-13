// Intl.DateTimeFormat().resolvedOptions().timeZone: just the local timezone name, read from the system (TZ environment variable, /etc/localtime),
// the name matches Node (ICU) character for character (ICU replaces some aliases with names it recognizes, e.g. Asia/Kolkata → Asia/Calcutta, Etc/UTC → UTC).
// This value varies by machine and TZ, so the test only checks two things: it matches Node byte for byte (the printed line), and the shape is correct.
const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
console.log(tz);
console.log(typeof tz === "string", tz.length > 0);
console.log(new Intl.DateTimeFormat().resolvedOptions().timeZone === tz);
// Each call gives the same name; the string can be compared, concatenated, and passed as an argument.
const again = Intl.DateTimeFormat().resolvedOptions().timeZone;
console.log(again === tz, again === "UTC" || again.indexOf("/") >= 0);
const pick = (s: string): string => "时区：" + s;
console.log(pick(Intl.DateTimeFormat().resolvedOptions().timeZone));
const list: string[] = [tz, again];
console.log(list.length, list[0] === list[1]);
console.log(tz.toUpperCase() === tz.toUpperCase(), tz.indexOf("Z") >= 0 || tz.indexOf("z") >= 0);
