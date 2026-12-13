// An empty object literal `{}` (no shape: the runtime builds it key by key) passed to a read-only parameter
// (predict_ro.rs; docs/design-v2-ir.md §3.5) stays out of Top like a literal with keys: a computed-key read finds
// what was written to it or Object.prototype's. Cases that must still see their keys: keys added after the call,
// keys added before it, a getter defined on it, class instances and prototypes passed to the same function, an
// Object.prototype key added later.
export {};
const out: string[] = [];

function validate(object: Record<string, any>, fields: Record<string, string> = {}, title = 'object'): void {
  if (object === null || typeof object !== 'object' || Array.isArray(object)) throw new TypeError(title);
  function checkField(name: string, expected: string) {
    const val = object[name];
    if (!Object.hasOwn(object, name) && val !== undefined) throw new TypeError(`${title}.${name} inherited`);
    if (val !== undefined && typeof val !== expected) throw new TypeError(`${title}.${name}: ${typeof val}`);
  }
  Object.entries(fields).forEach(([k, v]) => checkField(k, v));
}

class Rnd {
  constructor(public seed: number) {}
  next(): number {
    this.seed = (this.seed * 1103515245 + 12345) % 2147483648;
    return this.seed;
  }
}

function make(opts: { rnd?: () => number; lowS?: boolean } = {}) {
  validate(opts, { rnd: 'function', lowS: 'boolean' });
  const o = Object.assign({}, opts);
  const r = new Rnd(7);
  const rnd = o.rnd || (() => r.next());
  return { draw: () => rnd() % 1000, lowS: o.lowS ?? true };
}

const a = make();
const b = make({ lowS: false });
const c = make({ rnd: () => 42 });
out.push(String(a.draw()), String(a.draw()), String(a.lowS), String(b.lowS), String(c.draw()));

// keys written before and after the call
const empty: any = {};
validate(empty, { x: 'number' });
empty.x = 5;
validate(empty, { x: 'number' });
try {
  empty.x = 'no';
  validate(empty, { x: 'number' });
} catch (e) {
  out.push((e as Error).message);
}
const pre: any = {};
pre.y = 'yes';
validate(pre, { y: 'string' });
out.push(JSON.stringify(empty), JSON.stringify(pre));

// a getter on an empty literal, instances and prototypes
const g: any = {};
let calls = 0;
Object.defineProperty(g, 'z', { get() { calls++; return 3; }, enumerable: true });
validate(g, { z: 'number' });
validate(new Rnd(1), { seed: 'number', next: 'function' });
try {
  validate(Rnd.prototype, { next: 'string' });
} catch (e) {
  out.push((e as Error).message);
}
out.push(String(calls));

// Object.prototype gains a key the empty literal lacks
const late: any = {};
validate(late, { w: 'number' });
(Object.prototype as any).w = 'proto';
try {
  validate(late, { w: 'number' });
} catch (e) {
  out.push((e as Error).message);
}
delete (Object.prototype as any).w;

console.log(out.join('\n'));
