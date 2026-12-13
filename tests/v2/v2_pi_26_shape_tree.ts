export {};
// objects that get the same keys in different ways: literals (also ones with the same first keys), key by key, with other attributes, after
// Object.freeze / delete / setPrototypeOf: the keys keep their order and the values stay with their keys
const show = (o: any) => Object.keys(o).map((k) => k + "=" + String(o[k])).join(" ");
const mk = [
  () => ({ a: 1, b: 2, c: 3, d: 4, e: 5 }),
  () => ({ a: 1, b: 2, x: 3 }),
  () => ({ a: 1 }),
  () => ({ a: 1, b: 2, c: 3 }),
  () => ({ a: 1, b: 2, c: 3, d: 4, e: 5, f: 6, g: 7, h: 8 }),
  () => ({ b: 2, a: 1 }),
  () => ({ a: 1, b: 2, y: 9, z: 8 }),
];
for (let round = 0; round < 2; round++) for (const f of mk) console.log(show(f()));
function grow(n: number): any {
  const o: any = {};
  for (const k of ["a", "b", "c", "d", "e", "f"].slice(0, n)) o[k] = k.charCodeAt(0);
  return o;
}
for (let n = 0; n <= 6; n++) console.log(show(grow(n)), show(mk[n % mk.length]()));
class P {
  a = 1; b = 2; c = 3;
  constructor(more: boolean) { if (more) (this as any).d = 4; }
}
console.log(show(new P(true)), show(new P(false)), show(Object.assign(new P(false), { q: 1, d: 2 })));
const ro: any = { a: 1, b: 2 };
Object.defineProperty(ro, "c", { value: 3, enumerable: false, configurable: true });
ro.d = 4;
console.log(show(ro), JSON.stringify(Object.getOwnPropertyDescriptor(ro, "c")), show({ a: 1, b: 2, c: 3, d: 4 }));
Object.defineProperty(ro, "c", { enumerable: true, writable: true });
ro.c = 33;
console.log(show(ro));
const fr: any = Object.freeze({ a: 1, b: 2, c: 3, d: 4 });
try { fr.a = 2; } catch (e) { console.log((e as Error).message); }
try { fr.q = 2; } catch (e) { console.log((e as Error).message); }
console.log(show(fr), Object.isFrozen(fr), Object.isFrozen({ a: 1, b: 2, c: 3, d: 4 }));
const del: any = { a: 1, b: 2, c: 3, d: 4, e: 5 };
delete del.b;
del.b = 22;
console.log(show(del), "b" in { a: 1, c: 3 });
const pr: any = Object.setPrototypeOf({ a: 1, b: 2, c: 3 }, { up: "up", a: "shadowed" });
console.log(show(pr), pr.up, show(Object.setPrototypeOf({ a: 1, b: 2 }, Object.getPrototypeOf(pr))));
const ka = ["a", "b"];
const twice: any = { [ka[0]]: 1, b: 2, [ka[0]]: 3 };
console.log(show(twice), show(JSON.parse('{"a":1,"b":2,"a":3,"c":4}')));
// many keys (more than an object's own slots), and the same keys from a literal's prefix
const big: any = {};
for (let i = 0; i < 90; i++) big["k" + i] = i;
let sum = 0;
for (const k in big) sum += big[k];
const spread = { ...big, k3: "three", last: true };
console.log(sum, Object.keys(spread).length, spread.k3, (spread as any).k89, Object.keys(spread).slice(-2).join());
// dictionaries: many objects that start with a different key
const dict: any[] = [];
for (let i = 0; i < 40; i++) dict.push({ ["key" + i]: i, common: i * 2 });
let ok = 0;
for (let i = 0; i < 40; i++) if (dict[i]["key" + i] === i && dict[i].common === i * 2 && Object.keys(dict[i]).length === 2) ok++;
console.log(ok);
