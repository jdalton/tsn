// yaml's Collection / YAMLMap: the base class declares `items: unknown[]`, the subclass narrows it to `Pair[]` (stored with
// dynamic elements in the base's slot), and the items are passed to read-only `Pair[]` parameters (mapIncludes, findPair).
// The callee gets a new container holding the same instances (identity kept, writes through an element are seen).
class Pair {
  key: string;
  value: number;
  constructor(key: string, value: number) {
    this.key = key;
    this.value = value;
  }
}
class Collection {
  declare items: unknown[];
  count(): number {
    return this.items.length;
  }
}
class YMap extends Collection {
  items: Pair[] = [new Pair("a", 1), new Pair("b", 2)];
  has(key: string): boolean {
    return includes(this.items, key);
  }
}
function includes(items: Pair[], key: string): boolean {
  return items.some(p => p.key === key);
}
function findPair(items: Pair[], key: string): Pair | undefined {
  for (const it of items) if (it.key === key) return it;
  return undefined;
}
const m = new YMap();
const p = findPair(m.items, "b");
console.log(m.count(), m.has("a"), includes(m.items, "z"), p?.value, p === findPair(m.items, "b"), findPair(m.items, "z") === undefined);
if (p) p.value = 20;
console.log(findPair(m.items, "b")!.value, m.count());
