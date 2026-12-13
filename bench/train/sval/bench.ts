// sval: a JavaScript interpreter written in JavaScript — parse (acorn) and run generated programs: closures, classes,
// generators, destructuring, try / catch, array methods and recursion, with values exported back to the host.
import SvalNs from "sval";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const Sval: any = (SvalNs as any).default ?? SvalNs;
function program(i: number): string { const n = 12 + rnd(10), m = 200 + rnd(300); return `
  function fib(n) { return n < 2 ? n : fib(n - 1) + fib(n - 2) }
  class Acc { constructor(s) { this.s = s } add(x) { this.s += x; return this } get value() { return this.s } static of(s) { return new Acc(s) } }
  class Sq extends Acc { add(x) { return super.add(x * x) } }
  function* range(a, b, step = 1) { for (let i = a; i < b; i += step) yield i }
  const counter = (() => { let c = 0; return { inc: () => ++c, get: () => c } })()
  let primes = [], sieve = new Array(${m}).fill(true)
  for (let i = 2; i < ${m}; i++) { if (sieve[i]) { primes.push(i); for (let j = i * i; j < ${m}; j += i) sieve[j] = false } }
  const words = ${JSON.stringify(Array.from({ length: 30 }, () => word()))}
  const freq = words.reduce((m, w) => { m[w] = (m[w] || 0) + 1; return m }, {})
  const top = Object.entries(freq).sort(([a, x], [b, y]) => y - x || (a < b ? -1 : 1)).slice(0, 3).map(([w, c]) => w + c).join()
  let sq = new Sq(${i}); for (const v of range(0, 50, ${1 + i % 4})) { sq.add(v); counter.inc() }
  let caught = ''; try { null.x } catch (e) { caught = e.constructor.name } finally { counter.inc() }
  const { a, b: [c, ...rest], ...others } = { a: 1, b: [2, 3, 4], x: 5, y: ${i} }
  let label = ''; outer: for (let p = 0; p < 9; p++) { for (let q = 0; q < 9; q++) { if (p * q > ${10 + i % 30}) break outer; label = p + ':' + q } }
  const str = \`\${words[0]}-\${fib(${n})}-\${[...'héllo'].reverse().join('')}\`
  let sw = 0; switch (${i} % 3) { case 0: sw += 1; case 1: sw += 10; break; default: sw = 100 }
  exports.out = [fib(${n}), primes.length, primes[primes.length - 1], top, sq.value, Acc.of(3).add(4).value, counter.get(), caught, a + c + rest.length + others.y, label, str, sw, typeof Symbol(), JSON.stringify({ m: new Map([[1, 2]]).get(1), s: [...new Set(words)].length })].join('|')`; }
let h = 242, acc = 0;
for (let i = 0; i < 90; i++) {
  const it = new Sval({ ecmaVer: "latest", sandBox: true }); it.import("host", { twice: (x: number) => x * 2 }); it.run(program(i)); it.run("exports.t = host.twice(" + i + ")");
  const s = it.exports.out + "|" + it.exports.t; acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "hash", h);
