// `typeof x` and `!x` run no code of x (src/predict.rs: no ToPrimitive, x does not escape there): objects tested so
// keep their known shape; their fields, methods and conversions behave as in Node.
export {};
const out: string[] = [];
class Acc { n = 0; add(k: number): number { this.n += k; return this.n; } }
function check(o: unknown, title: string): void {
  if (o === null || typeof o !== 'object' || Array.isArray(o)) throw new TypeError(`${title} expected object, got ${typeof o}`);
  if (!o) throw new Error('falsy');
}
const conv = { valueOf() { out.push('valueOf'); return 7; }, toString() { out.push('toString'); return 's'; } };
const opts = { acc: new Acc(), step: 3, f: (x: number) => x * 2 };
check(opts, 'opts');
check(conv, 'conv');
let t = 0;
for (let i = 0; i < 1000; i++) {
  if (typeof opts.acc === 'object' && !!opts.acc) t = opts.acc.add(opts.f(opts.step));
}
out.push(String(t), typeof conv, String(!conv), String(+conv), `${conv}`, String(conv + ''));
const p = new Proxy({ a: 1 }, { get(tg, k) { out.push(`get ${String(k)}`); return Reflect.get(tg, k); } });
out.push(typeof p, String(!p), String(p.a));
const fn = function named() { return 1; };
out.push(typeof fn, String(!fn), typeof null, typeof undefined, typeof 1n, typeof Symbol('x'), String(!BigInt(0)), String(!String()), String(!Number.NaN));
try { check([1], 'arr'); } catch (e) { out.push((e as Error).message); }
try { check(5, 'num'); } catch (e) { out.push((e as Error).message); }
console.log(out.join('\n'));
