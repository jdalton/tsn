// humps: camelize / decamelize / pascalize / depascalize over generated nested objects and keys.
import humps from "humps";
let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const parts = ["user", "first", "name", "http", "id", "created", "at", "item", "list", "x", "my", "long", "key"];
function key(snake: boolean): string { const n = 1 + rnd(4), a: string[] = []; for (let i = 0; i < n; i++) a.push(parts[rnd(parts.length)]); return snake ? a.join("_") : a.map((s, i) => i ? s[0].toUpperCase() + s.slice(1) : s).join(""); }
function obj(d: number, snake: boolean): any { const o: any = {}; const n = 1 + rnd(5); for (let i = 0; i < n; i++) { const r = rnd(d > 2 ? 3 : 6); o[key(snake)] = r == 0 ? rnd(100) : r == 1 ? key(snake) : r == 2 ? [1, 2] : r == 3 ? obj(d + 1, snake) : r == 4 ? [obj(d + 1, snake), obj(d + 1, snake)] : null; } return o; }
let h = 5, acc = 0;
for (let i = 0; i < 8000; i++) {
  const o = obj(0, i % 2 == 0);
  const c = humps.camelizeKeys(o), d = humps.decamelizeKeys(c), p = humps.pascalizeKeys(o), q = humps.depascalizeKeys(p);
  const s = JSON.stringify([c, d, p, q]); acc += s.length; h = hash(h, s);
  h = hash(h, humps.camelize(key(true)) + humps.decamelize(key(false), { separator: "-" }) + humps.pascalize("hello_world_" + i) + humps.depascalize("HelloWorld" + i));
}
console.log("acc", acc, "hash", h);
