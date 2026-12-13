// Set.prototype.union / intersection / difference / symmetricDifference / isSubsetOf / isSupersetOf / isDisjointFrom (ES2025;
// mobx's ObservableSet calls them on a native Set): results, the order of the elements, and the calls made on a set-like
const t = (f: () => unknown): string => { try { const v = f(); return v instanceof Set ? "Set{" + [...v].join() + "}" : String(v); } catch (e) { return (e as Error).constructor.name + ": " + (e as Error).message; } };
const S: any = Set.prototype;
const ops = ["union", "intersection", "difference", "symmetricDifference", "isSubsetOf", "isSupersetOf", "isDisjointFrom"];
const sets = [[], [1], [1, 2], [2, 3], [1, 2, 3, 4], [4, 3, 2, 1, 0], [5]];
for (const op of ops) {
  const row: string[] = [];
  for (const a of sets) for (const b of sets) row.push(t(() => S[op].call(new Set(a), new Set(b))));
  console.log(op, row.join(" "));
}
// a set-like with logging getters and methods
const log: string[] = [];
function like(size: number, items: number[], hasF: (x: number) => boolean) {
  return {
    get size() { log.push("size"); return size; },
    get has() { log.push("get has"); return (x: number) => { log.push("has " + x); return hasF(x); }; },
    get keys() {
      log.push("get keys");
      return () => {
        log.push("keys"); let i = 0;
        return { get next() { log.push("get next"); return () => { log.push("next"); return i < items.length ? { value: items[i++], done: false } : { value: undefined, done: true }; }; }, return() { log.push("return"); return {}; } };
      };
    },
  };
}
for (const base of [[1, 2], [1, 2, 3, 4]]) for (const size of [1, 2, 3, Infinity]) for (const op of ops) {
  log.length = 0;
  const r = t(() => S[op].call(new Set(base), like(size, [1, 3, -0], (x) => x === 1)));
  console.log(base.join() + " " + size + " " + op + ": " + r + " :: " + log.join(","));
}
// the has callback deletes from / adds to this set while it is walked
const live = new Set([1, 2, 3, 4]);
console.log(t(() => (live as any).intersection({ size: 10, has(x: number) { if (x === 1) { live.delete(2); live.add(9); } return true; }, keys() { return [][Symbol.iterator](); } })));
const live2 = new Set<number>(); for (let i = 0; i < 40; i++) live2.add(i);
console.log(t(() => (live2 as any).difference({ size: 100, has(x: number) { if (x % 3 === 0) for (let k = x + 1; k < x + 3; k++) live2.delete(k); return x % 2 === 0; }, keys() { return [][Symbol.iterator](); } })));
// -0 from other's keys, the result's prototype, arguments that are not set-likes
console.log([...(new Set([0]) as any).union(new Set([-0]))].map((x: number) => Object.is(x, -0)).join(), [...(new Set() as any).union({ size: 1, has() { return false; }, keys() { return [-0][Symbol.iterator](); } })].map((x: number) => Object.is(x, -0)).join());
class Sub extends Set<number> {}
console.log((new Sub([1]) as any).union(new Set()).constructor.name, Object.getPrototypeOf((new Sub([1]) as any).intersection(new Set([1]))) === Set.prototype);
const s = new Set([1, 2]) as any;
console.log(t(() => s.union(1)), "|", t(() => s.union({})), "|", t(() => s.union({ size: -1 })), "|", t(() => s.union({ size: -1.5 })), "|", t(() => s.union({ size: 1 })), "|", t(() => s.union({ size: 1, has: 5 })));
console.log(t(() => s.union({ size: 1, has() {}, keys() { return 1; } })), "|", t(() => s.union({ size: 1, has() {}, keys() { return { next() { return 1; } }; } })), "|", t(() => s.union({ size: 1, has() {}, keys() { return { next: 5 }; } })));
console.log(t(() => S.union.call({}, s)), "|", t(() => s.union({ size: "x", has() {}, keys() {} })), "|", t(() => s.isSubsetOf([1])), "|", t(() => s.union({ size: undefined, has() {}, keys() {} })), "|", t(() => s.union({ size: 1n, has() {}, keys() {} })));
console.log(t(() => s.isSubsetOf({ size: Infinity, has() { return true; }, keys() {} })), t(() => s.union({ size: -0.5, has() {}, keys() { return { next() { return { done: true }; } }; } }).size), t(() => s.union(new Map([[3, 4]]))));
console.log(t(() => s.isDisjointFrom({ size: 0, has() { throw new Error("has"); }, keys() { return { next() { throw new Error("next"); }, return() { throw new Error("return"); } }; } })));
console.log(t(() => s.isSupersetOf({ size: 0, has() {}, keys() { return { next() { return { value: 7, done: false }; }, return() { throw new Error("from return"); } }; } })));
console.log(S.union.length, S.union.name, Object.getOwnPropertyNames(Set.prototype).join());
