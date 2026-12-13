export {};
// property order (cached per class), hasOwn on plain objects, case conversion
class P { #x = 1; y = 2; has(o: object): boolean { return #x in o; } }
const sym = Symbol("s");
function show(o: any): void { console.log(JSON.stringify(o), Reflect.ownKeys(o).map(String).join()); }
for (let i = 0; i < 3; i++) {
  const a: any = { b: 1, [sym]: 2, a: 3 };
  show(Object.assign({}, a));
  a[7] = 1; a[3] = 2;
  show(Object.assign({}, a)); show({ ...a, z: 1 });
  a.c = 5; delete a[7];
  show({ ...a });
  const f: any = Object.freeze({ q: 1, r: 2 });
  show({ ...f, q: 3 });
  const n: any = Object.create(null); n["01"] = 1; n.x = 2; n[1] = 3;
  show(Object.assign({ y: 0 }, n));
}
const p = new P();
console.log(Object.hasOwn(p, "#x"), Object.hasOwn(p, "y"), Object.hasOwn(p, "has"), p.has(p));
console.log(Object.hasOwn({ get g() { return 1; } }, "g"), Object.hasOwn(Object.create({ q: 1 }), "q"), Object.hasOwn({ q: undefined }, "q"));
console.log(Object.hasOwn({ [sym]: 1 }, sym), Object.hasOwn({ 1: 1 }, 1), Object.hasOwn({ 1: 1 }, "01"), Object.hasOwn(Object.prototype, "toString"));
console.log(Object.hasOwn(() => 0, "name"), Object.hasOwn([1], 0), Object.hasOwn([1], "length"), Object.hasOwn("ab" as any, 1));
const own = Object.prototype.hasOwnProperty;
console.log(own.call(p, "y"), own.call(p, "z"), own.call({ [sym]: 1 }, sym));
const words = ["", "a", "Z", "@", "[", "`", "{", "é", "É", "ß", "abc", "ABC", "aBc9-_", "ÀB", "ÿ", "İ", "Σ", "ΑΣ", "x".repeat(40) + "Y", "\u{10400}a"];
for (const w of words) console.log(JSON.stringify(w), w.toLowerCase(), w.toUpperCase(), w.toLowerCase() === w, w.toUpperCase() === w);
const long = "Some Long Header Name With Many Units In It ".repeat(3);
console.log(long.slice(5, 60).toLowerCase(), long.slice(5, 60).toUpperCase().slice(3, 20), new String("Ab").toLowerCase());
const m = new Map<string, number>([["a", 1], ["abc", 2]]);
console.log(m.get("A".toLowerCase()), m.get("ABC".toLowerCase()), m.get("xabc".slice(1).toLowerCase()));
