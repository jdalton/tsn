export {};
// library TypeErrors are catchable (they used to end the program)
function t(label: string, f: () => unknown): void {
  try { f(); console.log(label, "no error"); } catch (e) { console.log(label, (e as Error).constructor.name + ":", (e as Error).message); }
}
const a: any = {};
a.self = a;
t("circular", () => JSON.stringify(a));
const deep: any = { x: { y: [1, { z: null }] } };
deep.x.y[1].z = deep.x;
t("circular deep", () => JSON.stringify(deep));
const arr: any[] = [];
arr.push({ list: arr });
t("circular array", () => JSON.stringify(arr));
class Node2 { next: any = null; }
const n1 = new Node2(), n2 = new Node2(), n3 = new Node2(), n4 = new Node2();
n1.next = n2; n2.next = n3; n3.next = n4; n4.next = n1;
t("circular long", () => JSON.stringify({ head: n1 }));
const n5 = new Node2(), n6 = new Node2(), n7 = new Node2(), n8 = new Node2(), n9 = new Node2();
n5.next = n6; n6.next = n7; n7.next = n8; n8.next = n9; n9.next = n5;
t("circular longer", () => JSON.stringify([n5]));
t("map forEach str", () => new Map().forEach("s" as any));
t("from null cb", () => Array.from([1], null as any));
t("sort sym", () => [1].sort(Symbol("a") as any));
t("map null entry", () => new Map([null as any]));
t("set bool", () => new Set(true as any));
t("err toString s", () => (Error.prototype.toString as any).call("s"));
t("bigint json", () => JSON.stringify({ n: 1n }));
t("toJSON throws", () => JSON.stringify({ a: { toJSON() { throw new Error("tj"); } } }));
t("replacer throws", () => JSON.stringify({ a: 1 }, () => { throw new RangeError("rep"); }));
t("map receiver", () => (Map.prototype.get as any).call({}, 1));
t("set receiver", () => (Set.prototype.add as any).call(5, 1));
t("map call", () => (Map as any)());
t("map entries", () => new Map([1 as any]));
t("not iterable", () => new Set(5 as any));
t("weakmap key", () => new WeakMap().set(1 as any, 2));
t("weakset value", () => new WeakSet().add("s" as any));
t("weakref", () => new WeakRef(1 as any));
t("forEach cb", () => new Map().set(1, 2).forEach(5 as any));
t("forEach throws", () => { let n = 0; new Set([1, 2, 3]).forEach(() => { n++; if (n === 2) throw new Error("stop " + n); }); });
t("keys null", () => Object.keys(null as any));
t("assign null", () => Object.assign(null as any, {}));
t("fromEntries", () => Object.fromEntries([5] as any));
t("from fn", () => Array.from([1], 5 as any));
t("from null", () => Array.from(null as any));
t("sort cmp", () => [2, 1].sort(5 as any));
t("sort throws", () => [3, 2, 1].sort(() => { throw new Error("cmp"); }));
t("apply list", () => Math.max.apply(null, 5 as any));
t("num this", () => (Number.prototype.toFixed as any).call("x", 2));
t("bool this", () => (Boolean.prototype.toString as any).call(1));
t("str this", () => (String.prototype.trim as any).call(null));
t("str toString", () => (String.prototype.toString as any).call(1));
t("date this", () => (Date.prototype.getTime as any).call({}));
t("date toJSON", () => (Date.prototype.toJSON as any).call({ toISOString: 5 }));
t("err toString", () => (Error.prototype.toString as any).call(1));
t("toPrimitive", () => `${{ toString: null, valueOf: null } as any}`);
console.log("done");
