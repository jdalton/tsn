// Tests casing and whitespace checks over all code points: convert each code point to upper/lowercase individually, lowercase it placed on either side of Σ, and trim, printing checksums in segments.
function mix(h: number, s: string): number {
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 1000000007;
  return (h * 31 + s.length) % 1000000007;
}
let hu = 0;
let hl = 0;
let ht = 0;
let changedUp = 0;
let changedLow = 0;
let spaces = 0;
for (let cp = 0; cp <= 0x10ffff; cp++) {
  if (cp >= 0x30000 && cp < 0xe0000) continue; // This large range has no casing and is not whitespace, so skip it to save time.
  const s = String.fromCodePoint(cp);
  const up = s.toUpperCase();
  const low = s.toLowerCase();
  if (up !== s) changedUp++;
  if (low !== s) changedLow++;
  hu = mix(hu, up);
  hl = mix(hl, low);
  ht = mix(ht, ("a" + s + "Σ" + s + "b").toLowerCase());
  if ((" " + s + " ").trim().length === 0) spaces++;
  if (cp % 8192 === 8191) console.log(cp, hu, hl, ht);
}
console.log(changedUp, changedLow, spaces, hu, hl, ht);
