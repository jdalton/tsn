// Built-in prototype methods used as values, the way hardened libraries capture them (openai's x509-transport-state.ts:
// `export const find = WeakMap.prototype.get.bind(registry)`, x509-workload-identity-auth.ts: `Headers.prototype.get.call(headers, name)`).
const registry = new WeakMap<object, any>();
const seen = new WeakSet<object>();
export const find = WeakMap.prototype.get.bind(registry);
export const remember = WeakMap.prototype.set.bind(registry);
export const mark = WeakSet.prototype.add.bind(seen);
export const isMarked = WeakSet.prototype.has.bind(seen);
const k1 = {};
const k2 = {};
console.log(find(k1), isMarked(k1));
remember(k1, "one");
console.log(remember(k2, "two") === registry);
mark(k1);
console.log(find(k1), find(k2), isMarked(k1), isMarked(k2), mark(k2) === seen);

const counts = new Map<any, any>();
const setCount = Map.prototype.set.bind(counts);
const getCount = Map.prototype.get.bind(counts);
setCount("a", 1);
console.log(getCount("a"), getCount("b"), counts.size);

const header = (h: Headers, name: string): string | null => Headers.prototype.get.call(h, name);
const h = new Headers({ "Content-Type": "text/plain" });
console.log(header(h, "content-type"), header(h, "x"));
const has = Set.prototype.has;
const s = new Set([1, 2]);
console.log(has.call(s, 1), has.call(s, 3));
