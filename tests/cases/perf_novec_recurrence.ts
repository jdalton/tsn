// Recurrence loops (write X[i], read X[i-k]) prefixed with #pragma GCC novector (src/codegen/novec.rs): only affects how gcc compiles, and results must match Node.
// 1. sha1's message expansion: Uint32Array
const W = new Uint32Array(80);
function expand(seed: number): number {
  for (let i = 0; i < 16; i++) W[i] = (seed * (i + 1) * 2654435761) >>> 0;
  for (let i = 16; i < 80; i++) {
    const x = W[i - 3] ^ W[i - 8] ^ W[i - 14] ^ W[i - 16];
    W[i] = (x << 1) | (x >>> 31);
  }
  let h = 0;
  for (let i = 0; i < 80; i++) h = (h * 31 + W[i]) >>> 0;
  return h;
}
console.log("sha1-like", expand(1), expand(12345));

// 2. Fibonacci-style recurrence on a plain array (double)
function fib(n: number): number[] {
  const f: number[] = [0, 1];
  for (let i = 2; i < n; i++) f[i] = f[i - 1] + f[i - 2];
  return f;
}
console.log("fib", fib(80).slice(70).join(","));

// 3. An array on a field (this.w), reading earlier elements only in some branches
class Exp {
  w = new Int32Array(64);
  run(k: number): number {
    for (let i = 0; i < 64; i++) {
      if (i < 4) this.w[i] = i * k;
      else this.w[i] = (this.w[i - 4] + (i & 1 ? this.w[i - 1] : -this.w[i - 2])) | 0;
    }
    return this.w[63];
  }
}
console.log("field", new Exp().run(7), new Exp().run(-3));

// 4. Writing at i, reading i - 0 (not a recurrence, no pragma added) and reading another array
const a = new Float64Array(16), b = new Float64Array(16);
for (let i = 0; i < 16; i++) b[i] = i / 3;
for (let i = 1; i < 16; i++) a[i] = a[i - 0] + b[i - 1];
console.log("plain", a[15].toFixed(6));
