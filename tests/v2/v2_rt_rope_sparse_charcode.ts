// Sparse charCodeAt reads through concatenations, slices, narrow and wide leaves.
// Include both UTF-16 halves and out-of-range/fractional ToIntegerOrInfinity inputs.
function probe(s: string): void {
  let hash = 0;
  for (const i of [NaN, -Infinity, -1, -0.5, 0, 0.9, 1, 299, 300, 301, 302, 303, 304, s.length - 1, s.length, Infinity]) {
    const n = s.charCodeAt(i);
    hash = Math.imul(hash, 31) + (isNaN(n) ? -1 : n) | 0;
  }
  // A long scan follows the direct reads. Its tail reaches the same leaves after flattening.
  for (let i = 0; i < s.length; i++) hash = Math.imul(hash, 31) + s.charCodeAt(i) | 0;
  console.log(s.length, hash);
}

const left = 'Z' + 'a'.repeat(300) + 'x';
const right = 'Z' + 'b'.repeat(300) + 'x';
probe(left.substring(1, 301) + '🌙编辑' + right.substring(1, 301));
probe(left.substring(1, 301) + '-' + right.substring(1, 301));
let text = ('abc🌙' + '漢字').repeat(120);
for (let i = 0; i < 80; i++) {
  const pos = (i * 97) % text.length;
  text = text.substring(0, pos) + (i % 3 ? 'Ω' : 'go') + text.substring(pos + 1);
  if (i % 13 === 0) console.log(text.charCodeAt(pos), text.charCodeAt(pos + 1));
}
probe(text);
let deep = text;
for (let i = 0; i < 80; i++) deep = i % 2 ? deep + 'x' : 'y' + deep;
probe(deep);
