// Dictionary-mode objects (rt/tsn2_dict.h): a plain object whose keys are deleted keeps every observable behaviour —
// property order (integer keys ascending, then strings in insertion order, then symbols), for-in, Object.keys / values /
// entries, JSON.stringify, spread, Object.assign, descriptors, accessors, prototypes, integrity levels.
export {};   // (a module: strict mode, as v2 compiles everything)
function mk(n: number): any { const o: any = {}; for (let i = 0; i < n; i++) o["k" + i] = i; return o; }
const show = (o: any) => JSON.stringify(o);

// delete from the front, the middle and the end; re-add a deleted key (it goes last)
const a = mk(12);
delete a.k0; delete a.k5; delete a.k11;
a.k5 = "again"; a.z = 1;
console.log(Object.keys(a).join(), show(a));
console.log(a.k0, a.k5, a.k11, "k0" in a, "k5" in a, a.hasOwnProperty("k11"), Object.hasOwn(a, "z"));

// order: integer keys first (ascending), strings by insertion, symbols last
const sym = Symbol("s");
const b: any = mk(10);
b[7] = "seven"; b[sym] = "sym"; b[2] = "two"; b["01"] = "not an index"; b[-1] = "neg";
delete b.k3; delete b[7]; b[7] = "seven again"; b[1.5] = "frac";
console.log(Object.keys(b).join(), Reflect.ownKeys(b).length, Object.getOwnPropertySymbols(b).length);
const seen: string[] = []; for (const k in b) seen.push(k); console.log(seen.join());
console.log(show(b), Object.values(b).length, Object.entries(b)[0].join(":"));
console.log(show({ ...b, extra: 1 }), show(Object.assign({ first: 0 }, b)));
const { k1, k2, ...rest } = b; console.log(k1, k2, Object.keys(rest).join());

// a FIFO window (an LRU's eviction pattern): thousands of adds and deletes of the oldest key
const w: any = Object.create(null); let acc = 0;
for (let i = 0; i < 300; i++) w["k" + i] = i;
for (let i = 0; i < 5000; i++) { w["k" + (i + 300)] = i; delete w["k" + i]; acc += w["k" + (i + 1)] | 0; if (i % 997 === 0) acc += Object.keys(w).length; }
console.log(acc, Object.keys(w).length, Object.keys(w)[0], Object.keys(w)[299], w.k5299, w.k4999);
// delete everything, then use it again
for (const k of Object.keys(w)) delete w[k];
console.log(Object.keys(w).length, show(w)); w.back = 1; console.log(show(w));
// delete while a for-in runs: a key deleted before it is reached is not visited
const fi: any = mk(20); const got: string[] = [];
for (const k in fi) { got.push(k); delete fi["k" + (+k.slice(1) + 1)]; }
console.log(got.join());
// random adds / deletes checked against a Map
let seed = 7; const rnd = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
const d: any = {}, m = new Map<string, number>();
for (let i = 0; i < 20000; i++) {
  const k = "x" + rnd(400), op = rnd(10);
  if (op < 5) { d[k] = i; if (!m.has(k)) m.set(k, i); else m.set(k, i); }
  else if (op < 9) { delete d[k]; m.delete(k); }
  else if ((d[k] === undefined) !== !m.has(k) || (m.has(k) && d[k] !== m.get(k))) console.log("MISMATCH", k);
}
console.log(Object.keys(d).length === m.size, Object.keys(d).join() === [...m.keys()].join(), Object.values(d).join() === [...m.values()].join());

// accessors, attributes, defineProperty and descriptors on a dictionary
const acc2: any = mk(12); delete acc2.k1;
let hidden = 5;
Object.defineProperty(acc2, "g", { get() { return hidden * 2; }, set(v) { hidden = v; }, enumerable: true, configurable: true });
Object.defineProperty(acc2, "ro", { value: 1, writable: false, enumerable: false, configurable: false });
acc2.g = 21;
console.log(acc2.g, hidden, Object.keys(acc2).includes("g"), Object.keys(acc2).includes("ro"), show(Object.getOwnPropertyDescriptor(acc2, "ro")), typeof Object.getOwnPropertyDescriptor(acc2, "g")!.get);
try { "use strict"; acc2.ro = 2; console.log("no throw", acc2.ro); } catch (e: any) { console.log(e.constructor.name); }
try { delete acc2.ro; console.log("deleted?", "ro" in acc2); } catch (e: any) { console.log(e.constructor.name); }
Object.defineProperty(acc2, "k2", { enumerable: false }); console.log(Object.keys(acc2).includes("k2"), acc2.k2);
delete acc2.g; console.log("g" in acc2, acc2.g);
console.log(Object.keys(Object.getOwnPropertyDescriptors(acc2)).length);

// prototypes: a dictionary with a prototype, a dictionary as a prototype, setPrototypeOf
const base: any = mk(12); delete base.k4; base.inherited = "from base";
const child: any = Object.create(base); child.own = 1;
console.log(child.k3, child.k4, child.inherited, "k3" in child, Object.keys(child).join());
delete base.inherited; console.log(child.inherited); base.later = "later"; console.log(child.later);
for (let i = 0; i < 3; i++) { base["m" + i] = i; }
const ks: string[] = []; for (const k in child) ks.push(k); console.log(ks.join());
Object.setPrototypeOf(base, { viaProto: "p" }); console.log(child.viaProto, base.viaProto, Object.getPrototypeOf(base).viaProto);
const dn: any = mk(10); delete dn.k0; Object.setPrototypeOf(dn, null); console.log(typeof dn.toString, Object.getPrototypeOf(dn), dn.k1);
class Animal { speak() { return "..." } }
const inst: any = mk(10); delete inst.k9; delete inst.k2; Object.setPrototypeOf(inst, Animal.prototype); console.log(inst.speak(), inst instanceof Animal);

// integrity levels
const fz: any = mk(10); delete fz.k0;
Object.preventExtensions(fz);
try { fz.nope = 1; console.log("added?", "nope" in fz); } catch (e: any) { console.log(e.constructor.name); }
delete fz.k1; fz.k2 = "w"; console.log(Object.isExtensible(fz), Object.isSealed(fz), Object.keys(fz).length, fz.k2);
Object.seal(fz); try { delete fz.k3; console.log("k3" in fz); } catch (e: any) { console.log(e.constructor.name, "k3" in fz); }
fz.k3 = "still writable"; console.log(Object.isSealed(fz), Object.isFrozen(fz), fz.k3);
Object.freeze(fz); try { fz.k3 = 0; console.log(fz.k3); } catch (e: any) { console.log(e.constructor.name, fz.k3); }
console.log(Object.isFrozen(fz), show(fz));

// class instances: deleting a field, then methods still work on it (the general bodies)
class P { x = 1; y = 2; z = 3; a = 4; b = 5; c = 6; d = 7; e = 8; f = 9; g = 10; #priv = 42; sum() { return this.x + this.y + (this.z ?? 100) + this.#priv; } has() { return #priv in this; } }
const pi = new P(); delete (pi as any).z; delete (pi as any).a;
console.log(pi.sum(), pi.has(), Object.keys(pi).join(), show(pi)); (pi as any).z = 3; console.log(pi.sum(), Object.keys(pi).join());
const p2 = new P(); console.log(p2.sum(), Object.keys(p2).join());

// many objects of one shape deleting the same key (a shape that exists is reused), and small objects
const outs: string[] = [];
for (let i = 0; i < 2000; i++) { const u: any = { id: i, name: "n" + i, password: "x", email: "e", a: 1, b: 2, c: 3, d: 4, e: 5, f: 6 }; delete u.password; if (i % 500 === 0) outs.push(show(u)); }
console.log(outs.join("|"));
const small: any = {}; for (let i = 0; i < 3000; i++) { small["id" + i] = i; if (i >= 3) delete small["id" + (i - 3)]; }
console.log(show(small));

// structuredClone, Object.fromEntries round trip, JSON round trip, console.log of a dictionary
const sc: any = mk(11); delete sc.k10; sc.nested = { q: [1, 2] }; delete sc.k0;
console.log(show(structuredClone(sc)), show(Object.fromEntries(Object.entries(sc))), show(JSON.parse(JSON.stringify(sc))));
const tiny: any = mk(10); for (let i = 1; i < 10; i++) delete tiny["k" + i]; tiny.b = "two";
console.log(tiny, Object.keys(tiny).length);
// arrays of dictionaries sorted / compared, `in`, optional chaining, computed numeric keys
const cnt: any = {}; for (const wd of "the quick brown fox jumps over the lazy dog the end".split(" ")) cnt[wd] = (cnt[wd] || 0) + 1;
delete cnt.the; for (let i = 0; i < 12; i++) cnt["w" + i] = i; delete cnt.w3; cnt[3] = "three"; cnt[10] = "ten"; delete cnt[3];
console.log(Object.entries(cnt).map(([k, v]) => k + "=" + v).join(" "), cnt?.fox, cnt[10], cnt["10"], 10 in cnt, 3 in cnt);
