// Values only tested, and parameters only tested (predict_ro.rs `test_only`, the read-only rule's no-read case;
// predict_copy.rs key-by-key copies; docs/design-v2-ir.md §3.5): a computed-key read whose result is only compared or
// `typeof`-ed, a parameter that is only checked (and returned), Object.assign / spread of literals key by key. Every
// value must be what Node prints, also where the shortcuts must not apply: a getter on the class chain, a result that is
// used, a literal that gains a key after it was copied, an unknown source.
export {};
const out: string[] = [];

// a checker that only tests its argument and returns it
function aobj<T>(v: T, title = 'object'): T {
  if (v === null || typeof v !== 'object' || Array.isArray(v)) throw new TypeError('expected ' + title);
  return v;
}
function afn<T>(v: T, title: string): T {
  if (typeof v !== 'function') throw new TypeError(title + ' expected function, got ' + typeof v);
  return v;
}
class Fld {
  constructor(public order: number) {}
  add(a: number, b: number) { return (a + b) % this.order; }
  mul(a: number, b: number) { return (a * b) % this.order; }
  neg(a: number) { return (this.order - a) % this.order; }
}
class Acc extends Fld {
  get add2() { out.push('getter ran'); return (a: number) => a + 2; }
}
const NAMES = ['add', 'mul', 'neg'] as const;
function validate(f: Fld): Fld {
  aobj(f, 'field');
  for (const n of NAMES) afn((f as any)[n], 'field.' + n);
  return f;
}
const fields = [new Fld(7), new Fld(11), new Fld(13), new Fld(17), new Fld(19), new Fld(23)];
for (const f of fields) validate(f);
out.push(fields.map((f) => f.mul(f.add(3, 4), f.neg(2))).join(','));
const acc = new Acc(5);
validate(acc);
out.push(String(typeof (acc as any)['add2']), String(acc.mul(2, 4)));
try { validate({ add: 1 } as any); } catch (e) { out.push((e as Error).message); }
// the result used, not only tested
const picked = NAMES.map((n) => (fields[1] as any)[n].call(fields[1], 5, 9));
out.push(picked.join(','));

// literals of several shapes through a checker, past the k-limit
const objs = [{ a: 1 }, { b: [2] }, { c: 'x' }, { d: null }, { e: { f: 1 } }, [1, 2], new Fld(3)];
let n = 0;
for (const o of objs) {
  try { aobj(o); n++; } catch { n += 100; }
}
out.push(String(n));
(objs[4] as any).e.f = 42;
out.push(JSON.stringify(objs[4]));

// key-by-key copies
const opts = { lowS: true, extra: { v: 1 } };
const copy = Object.assign({}, opts);
const spread = { ...opts, more: 2 };
copy.extra.v = 2; // the same inner object
out.push(JSON.stringify(copy), JSON.stringify(spread), String(spread.extra === opts.extra));
const later: any = { k1: 'a' };
const c1 = { ...later };
later.k2 = 'b'; // after the copy: not in it
const c2 = Object.assign({}, later);
out.push(JSON.stringify(c1), JSON.stringify(c2));
const keyed: any = { x: 1 };
const kk = 'y' + String(fields.length);
keyed[kk] = 'dyn';
out.push(JSON.stringify({ ...keyed }), JSON.stringify(Object.assign({ z: 0 }, keyed, 'ab', null, 7)));
const unknown = JSON.parse('{"randomBytes": 5, "hmac": "h"}');
const merged = Object.assign({}, unknown, { lowS: false });
out.push(String(merged.randomBytes ?? 'none'), String(merged.hmac), String(merged.lowS));

console.log(out.join('\n'));
