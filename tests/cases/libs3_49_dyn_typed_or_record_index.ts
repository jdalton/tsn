// fuse.js's createPatternAlphabet: the table is Int32Array | Record<number, number> (a dynamic value), written and read by character code
type Alphabet = Int32Array | Record<number, number>;
function alphabet(pattern: string): Alphabet {
  let maxCode = 0;
  for (let i = 0; i < pattern.length; i++) maxCode = Math.max(maxCode, pattern.charCodeAt(i));
  const mask: Alphabet = maxCode < 0x400 ? new Int32Array(maxCode < 256 ? 256 : maxCode + 1) : {};
  for (let i = 0; i < pattern.length; i += 1) {
    const code = pattern.charCodeAt(i);
    mask[code] = (mask[code] || 0) | (1 << (pattern.length - i - 1));
  }
  return mask;
}
const a = alphabet("abca");
console.log(a[97], a[98], a[99], a[100] | 0, a[5000] | 0);
const b = alphabet("中文中");
console.log(b[20013], b[25991], b[97] | 0);
console.log(a[5000], b[1], a[97] + 1, a[6000] + 1);
