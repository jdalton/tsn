// kind-of: the type name of generated values (primitives, boxed, arrays, typed arrays, maps, sets, errors, dates,
// regexps, generators, arguments, buffers, promises, symbols).
import kindOf from "kind-of";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function* gen() { yield 1; }
function args(..._a: any[]) { return arguments; }
const makers: (() => any)[] = [() => undefined, () => null, () => rnd(9), () => word(), () => rnd(2) == 0, () => Symbol(word()), () => BigInt(rnd(99)), () => [rnd(9)], () => ({ a: rnd(9) }), () => new Date(0), () => /x/g, () => new Error(word()), () => new TypeError("t"), () => new Map(), () => new Set([1]), () => new WeakMap(), () => new WeakSet(), () => new Uint8Array(2), () => new Float64Array(1), () => new Int16Array(3), () => Buffer.from("ab"), () => Promise.resolve(1), () => gen(), () => gen, () => args(1, 2), () => function () {}, () => () => 1, () => new Number(3), () => new String("s"), () => new Boolean(false), () => Object.create(null), () => new ArrayBuffer(4), () => new Map().entries(), () => [1][Symbol.iterator]()];
const counts = new Map<string, number>(); let h = 47;
for (let i = 0; i < 300000; i++) { const k = kindOf(makers[rnd(makers.length)]()); counts.set(k, (counts.get(k) || 0) + 1); h = hash(h, k); }
console.log(makers.map((m) => kindOf(m())).join(" "));
console.log([...counts].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([k, v]) => k + "=" + v).join(" "));
console.log("hash", h);
