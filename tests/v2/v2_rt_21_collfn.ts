// Map / Set get / has / set / add / delete at sites of unknown receiver (rt/tsn2_collfn.h): the built-ins inline through the
// site's cache; user classes with the same method names, subclasses, overridden prototype methods, wrong receivers.
function get(m: any, k: any): any { return m.get(k); }
function has(m: any, k: any): any { return m.has(k); }
function set(m: any, k: any, v: any): any { return m.set(k, v); }
function add(s: any, k: any): any { return s.add(k); }
function del(m: any, k: any): any { return m.delete(k); }

const m = new Map<any, any>();
const s = new Set<any>();
for (let i = 0; i < 100; i++) { set(m, i, "v" + i); add(s, i % 7); }
console.log(get(m, 5), get(m, 500), has(m, 99), has(m, 100), m.size, s.size, has(s, 3), has(s, 9));
console.log(set(m, "k", 1) === m, add(s, "x") === s, del(m, 5), del(m, 5), del(s, "x"), del(s, "y"), m.size, s.size);
set(m, NaN, "nan"); set(m, -0, "zero");
console.log(get(m, NaN), get(m, 0), has(m, +0), get(m, "5"), get(m, 5));
const key = { a: 1 };
set(m, key, "obj"); console.log(get(m, key), get(m, { a: 1 }));
class Store { data: Record<string, number> = {}; get(k: string) { return this.data[k] ?? -1; } set(k: string, v: number) { this.data[k] = v; return this; } has(k: string) { return k in this.data; } add(k: string) { this.data[k] = 0; return 1; } delete(k: string) { return delete this.data[k]; } }
const st = new Store();
console.log(set(st, "a", 3) === st, get(st, "a"), get(st, "b"), has(st, "a"), add(st, "z"), del(st, "a"), has(st, "a"));
class Counted extends Map<any, any> { gets = 0; get(k: any) { this.gets++; return super.get(k); } }
const cm = new Counted([[1, "one"]]);
console.log(get(cm, 1), get(cm, 2), cm.gets, has(cm, 1), set(cm, 2, "two") === cm, get(cm, 2), cm.gets);
class MySet extends Set<number> {}
const ms = new MySet([1, 2]);
console.log(has(ms, 2), add(ms, 3) === ms, del(ms, 1), ms.size);
const wm = new WeakMap<object, number>(); wm.set(key, 7);
console.log(get(wm, key), has(wm, key), del(wm, key), has(wm, key));
const orig = Map.prototype.get;
(Map.prototype as any).get = function (this: Map<any, any>, k: any) { return "patched:" + orig.call(this, k); };
console.log(get(m, 1));
Map.prototype.get = orig;
console.log(get(m, 1));
try { get(Object.create(Map.prototype), 1); } catch (e: any) { console.log(e instanceof TypeError); }
try { get({}, 1); } catch (e: any) { console.log(e instanceof TypeError); }
const big = new Map<number, number>();
for (let i = 0; i < 5000; i++) set(big, i, i * 2);
let sum = 0;
for (let i = 0; i < 5000; i += 3) { sum += get(big, i); if (i % 2) del(big, i); }
console.log(sum, big.size, has(big, 3), has(big, 6));
