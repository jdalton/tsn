// An object literal read at a computed key, or asked Object.hasOwn, does not escape (predict.rs get_elem, predict_natives.rs
// native_call): what its keys hold, now and after later writes, does (the read can return any of it). A validator walking
// the fields of a "field object" by name, then calls through it; values stored after the walk and read back by key;
// inherited keys; a getter on Object.prototype (then the literal itself escapes: the getter receives it).
export {};
const out: string[] = [];

function validate(o: Record<string, unknown>, fields: Record<string, string>): void {
  for (const name in fields) {
    const want = fields[name];
    if (!Object.hasOwn(o, name)) throw new Error('missing ' + name);
    const v = o[name];
    if (typeof v !== want) throw new Error(`${name}: ${typeof v} is not ${want}`);
  }
}
function field(m: number) {
  const f = {
    m,
    add(a: number, b: number) { return (a + b) % m; },
    mul(a: number, b: number) { return (a * b) % m; },
  };
  validate(f, { m: 'number', add: 'function', mul: 'function' });
  return f;
}
const F = field(13);
let t = 1;
for (let i = 0; i < 4000; i++) t = F.add(F.mul(t, 5), i & 7);
out.push(String(t));
try { validate(F, { sub: 'function' }); } catch (e) { out.push((e as Error).message); }
try { validate(F, { m: 'string' }); } catch (e) { out.push((e as Error).message); }

// values written after a read by key reach the result of the next one
const box: Record<string, unknown> = { a: 1 };
const keys = ['a', 'b', 'toString', 'constructor', 'hasOwnProperty'];
out.push(keys.map((k) => typeof box[k]).join(','));
box.b = { inner: [1, 2, 3] };
box['c'] = (x: number) => x * 3;
const got = box['b'] as { inner: number[] };
got.inner.push(4);
out.push(String(got.inner.length), String((box[String('c')] as (x: number) => number)(5)), String(Object.hasOwn(box, 'c')));
out.push(String(Object.hasOwn(box, 'toString')), String(Object.hasOwn(box, { toString() { return 'a'; } } as unknown as string)));

// numeric and symbol keys
const nk: Record<string | number | symbol, unknown> = { 0: 'zero', 1: 'one' };
const sym = Symbol('s');
nk[sym] = 'sym';
let ns = '';
for (let i = 0; i < 3; i++) ns += String(nk[i]) + ';';
out.push(ns, String(nk[sym]), String(Object.hasOwn(nk, sym)), String(Object.hasOwn(nk, 2)));

// a getter defined on Object.prototype runs with the literal as its receiver
const seen: unknown[] = [];
Object.defineProperty(Object.prototype, 'peek', { get() { seen.push(this); return 42; }, configurable: true });
const lit = { q: 1 };
const kk = ['q', 'peek'];
out.push(kk.map((k) => String((lit as Record<string, unknown>)[k])).join(','));
(seen[0] as { q: number }).q = 7;
out.push(String(lit.q), String(seen[0] === lit));
delete (Object.prototype as Record<string, unknown>).peek;
console.log(out.join('\n'));
