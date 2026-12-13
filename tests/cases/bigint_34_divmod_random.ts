// bigint division and remainder: random lengths (from tens to thousands of digits), signs, divisors near powers of 2, compared one by one against Node (aggregated into a checksum, then a few samples printed).
let seed = 0x12345678n;
function rnd(bits: number): bigint {
  let x = 0n;
  for (let i = 0; i < bits; i += 32) {
    seed = (seed * 6364136223846793005n + 1442695040888963407n) & 0xffffffffffffffffn;
    x = (x << 32n) | (seed >> 32n);
  }
  return x >> BigInt(Math.max(0, Math.ceil(bits / 32) * 32 - bits));
}
const sizes = [33, 64, 65, 95, 96, 97, 128, 191, 255, 256, 257, 300, 383, 384, 511, 512, 513, 1000, 2048, 4000];
let acc = 0n;
const M = (1n << 61n) - 1n;
let samples: string[] = [];
let count = 0;
for (const sa of sizes) {
  for (const sb of sizes) {
    if (sb > sa + 64) continue;
    for (let k = 0; k < 40; k++) {
      let a = rnd(sa);
      let b = rnd(sb);
      if (b === 0n) b = 1n;
      if (k % 5 === 1) b = (1n << BigInt(sb)) - 1n;
      if (k % 5 === 2) a = b * rnd(sa - sb + 8) + (b - 1n);
      if (k % 3 === 1) a = -a;
      if (k % 4 === 3) b = -b;
      const q = a / b;
      const r = a % b;
      if (q * b + r !== a) throw new Error('identity broken');
      acc = (acc * 1000003n + ((q % M) + M) + ((r % M) + M)) % M;
      count++;
      if (k === 7 && sa === 512 && (sb === 256 || sb === 257)) samples.push(`${q.toString(16).slice(0, 20)} ${r.toString(16).slice(-20)}`);
    }
  }
}
console.log(count, acc);
console.log(samples.join('\n'));
