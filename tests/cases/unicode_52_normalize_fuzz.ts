// Random compare against Node (3): randomly build strings with various combining marks, Hangul letters, and compatibility characters, normalize under the four forms, and print checksums by code unit.
let seed = 424242;
function rnd(n: number): number {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return Math.floor(seed / 65536) % n;
}
const pool: number[] = [
  0x61, 0x65, 0x6f, 0x41, 0x45, 0xe9, 0xc5, 0x1ea1, 0x1e69, 0x3b1, 0x3ac, 0x439, 0x419,
  0x300, 0x301, 0x302, 0x303, 0x304, 0x307, 0x308, 0x30a, 0x323, 0x327, 0x328, 0x31b, 0x345, 0x5b0, 0x5bc, 0x64b, 0x651, 0x93c, 0x94d, 0x3099, 0x309a,
  0x1100, 0x1112, 0x1161, 0x1175, 0x11a8, 0x11ab, 0x11c2, 0xac00, 0xd55c, 0xd7a3,
  0x304b, 0x30cf, 0xff76, 0xff9e, 0xff9f, 0xfb01, 0x2460, 0x00b5, 0x212b, 0x2126, 0x1f600, 0x1d15e, 0x1d157, 0x1d165, 0x2f800, 0xfa0e, 0x4e2d, 0x20, 0xd83d, 0xde00,
];
function mk(): string {
  const n = rnd(9);
  const cps: number[] = [];
  for (let i = 0; i < n; i++) cps.push(pool[rnd(pool.length)]);
  return String.fromCodePoint(...cps);
}
function mix(h: number, s: string): number {
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 1000000007;
  return (h * 31 + s.length) % 1000000007;
}
const forms: string[] = ["NFC", "NFD", "NFKC", "NFKD"];
let h = 0;
let stable = 0;
for (let round = 0; round < 6000; round++) {
  const s = mk();
  const c = s.normalize("NFC");
  const d = s.normalize("NFD");
  const kc = s.normalize("NFKC");
  const kd = s.normalize("NFKD");
  h = mix(mix(mix(mix(h, c), d), kc), kd);
  if (c.normalize("NFD") === d && d.normalize("NFC") === c && kd.normalize("NFKC") === kc && s.normalize(forms[round % 4]) === [c, d, kc, kd][round % 4]) stable++;
  if (round % 500 === 499) console.log(round, h, stable, s.length, c.length, d.length, kc.length, kd.length);
}
console.log(h, stable);
