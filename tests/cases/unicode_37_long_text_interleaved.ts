// Tests interleaving several access patterns on long text: compare from both ends toward the middle (palindrome check), advance multiple cursors forward simultaneously, and cut words while scanning.
function build(count: number): string {
  const units: string[] = ["上", "海", "自", "来", "水", "😀", "é", "a", "𝒳", " "];
  let s = "";
  let seed = 99;
  for (let i = 0; i < count; i++) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    s += units[Math.floor(seed / 65536) % units.length];
  }
  return s;
}
const half = build(1200);
let mirror = "";
for (let i = half.length - 1; i >= 0; i--) mirror += half.charAt(i);
const pal = half + mirror;
console.log(half.length, mirror.length, pal.length, [...pal].length);
function isPalindromeUnits(s: string): boolean {
  let i = 0;
  let j = s.length - 1;
  while (i < j) {
    if (s.charCodeAt(i) !== s.charCodeAt(j)) return false;
    i++;
    j--;
  }
  return true;
}
console.log(isPalindromeUnits(pal), isPalindromeUnits(half), isPalindromeUnits(pal + "x"), isPalindromeUnits("上海自来水来自海上"), isPalindromeUnits("😀"));
let a = 0;
let b = Math.floor(pal.length / 3);
let c = Math.floor((pal.length * 2) / 3);
let mix = 0;
while (c < pal.length) {
  mix = (mix * 31 + pal.charCodeAt(a) + pal.charCodeAt(b) * 3 + pal.charCodeAt(c) * 7) % 1000000007;
  a++;
  b++;
  c++;
}
console.log(mix, a, b, c);
const words: string[] = [];
let start = 0;
for (let i = 0; i <= half.length; i++) {
  if (i === half.length || half[i] === " ") {
    if (i > start) words.push(half.slice(start, i));
    start = i + 1;
  }
}
let total = 0;
let longest = "";
for (const w of words) {
  total += w.length;
  if (w.length > longest.length) longest = w;
}
console.log(words.length, total, longest.length, words[0], words[words.length - 1], half.split(" ").length);
let same = 0;
for (let i = 0; i < half.length; i++) {
  if (half.charAt(i) === mirror.charAt(half.length - 1 - i)) same++;
}
console.log(same, same === half.length);
let zig = 0;
for (let k = 0; k < 2000; k++) {
  const i = k % 2 === 0 ? k : pal.length - 1 - k;
  zig = (zig * 31 + pal.charCodeAt(i)) % 1000000007;
}
console.log(zig);
