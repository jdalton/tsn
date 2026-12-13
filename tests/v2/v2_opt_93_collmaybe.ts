// Map / Set get / set / has / delete / add on a receiver the solve does not know: the table read behind the class test,
// anything else (own key, subclass, a non-collection with those methods, a Set's get) through the cache
function g(o: any, k: any): any { return o.get(k); }
function s(o: any, k: any, v: any): any { return o.set(k, v); }
function h(o: any, k: any): any { return o.has(k); }
function d(o: any, k: any): any { return o.delete(k); }
function a(o: any, k: any): any { return o.add(k); }
class M2 extends Map<any, any> { get(k: any) { return "sub:" + super.get(k); } }
const own: any = new Map(); own.get = (k: any) => "own:" + k;
const fake = { get: (k: any) => "fake:" + k, set() { return 1; }, has: () => "yes", delete: () => "del", add: () => "add" };
const out: any[] = [];
for (const m of [new Map<any, any>(), new M2(), own, fake]) {
  out.push(s(m, "x", 1) === m, s(m, -0, 2) === m, s(m, NaN, 3) === m, g(m, "x"), g(m, 0), g(m, NaN), g(m, "y"), h(m, "x"), h(m, +0), d(m, "x"), d(m, "x"), h(m, "x"));
}
for (const st of [new Set<any>(), fake]) {
  out.push(a(st, 1) === st, a(st, 1) === st, a(st, -0) === st, h(st, 0), h(st, 2), d(st, 1), d(st, 1), h(st, 1));
}
try { g(new Set(), 1); } catch (e) { out.push((e as Error).constructor.name); }
try { a(new Map(), 1); } catch (e) { out.push((e as Error).constructor.name); }
try { g(null, 1); } catch (e) { out.push((e as Error).constructor.name); }
const big = new Map<number, number>();
let t = 0;
for (let i = 0; i < 1000; i++) s(big, i, i * 2);
for (let i = 0; i < 1000; i += 3) t += g(big, i) + (h(big, i + 1) ? 1 : 0) + (d(big, i) ? 1 : 0);
out.push(t, big.size);
console.log(JSON.stringify(out));
