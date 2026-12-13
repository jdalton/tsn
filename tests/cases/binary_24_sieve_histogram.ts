// Uint32Array as a counting table: byte histogram; Int32Array for dynamic programming.
function histogram(data: Uint8Array): Uint32Array {
  const h = new Uint32Array(256);
  for (const b of data) h[b]++;
  return h;
}
const text = new TextEncoder().encode("the quick brown fox jumps over the lazy dog; THE END.");
const h = histogram(text);
let top = 0;
for (let i = 1; i < 256; i++) if (h[i] > h[top]) top = i;
console.log(top, h[top], h[32], h[101], h[0], h.reduce((s, x) => s + x, 0) === text.length);
let used = 0;
h.forEach((c) => {
  if (c > 0) used++;
});
console.log(used, h.filter((c) => c >= 3).length, h.indexOf(4), h.findIndex((c) => c === 5));
// Longest common subsequence (two rolling rows).
function lcs(a: Uint8Array, b: Uint8Array): number {
  let prev = new Int32Array(b.length + 1);
  let cur = new Int32Array(b.length + 1);
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      cur[j] = a[i - 1] === b[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
    }
    const t = prev;
    prev = cur;
    cur = t;
  }
  return prev[b.length];
}
const enc = new TextEncoder();
console.log(lcs(enc.encode("AGGTAB"), enc.encode("GXTXAYB")), lcs(enc.encode("kitten"), enc.encode("sitting")), lcs(enc.encode(""), enc.encode("abc")));
// Edit distance.
function editDistance(s: string, t: string): number {
  const a = enc.encode(s);
  const b = enc.encode(t);
  const d = new Uint16Array((a.length + 1) * (b.length + 1));
  const w = b.length + 1;
  for (let i = 0; i <= a.length; i++) d[i * w] = i;
  for (let j = 0; j <= b.length; j++) d[j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i * w + j] = Math.min(d[(i - 1) * w + j] + 1, d[i * w + j - 1] + 1, d[(i - 1) * w + j - 1] + cost);
    }
  }
  return d[a.length * w + b.length];
}
console.log(editDistance("kitten", "sitting"), editDistance("", "abc"), editDistance("same", "same"), editDistance("flaw", "lawn"));
// Counting sort.
function countingSort(data: Uint8Array): Uint8Array {
  const counts = histogram(data);
  const out = new Uint8Array(data.length);
  let o = 0;
  for (let v = 0; v < 256; v++) for (let k = 0; k < counts[v]; k++) out[o++] = v;
  return out;
}
console.log(countingSort(new Uint8Array([200, 3, 255, 3, 0, 17, 200])).join(","));
