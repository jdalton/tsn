// A dynamic-shaped value (its type is read by computed key through `unknown`) spread into an object literal of a fixed-shape type:
// each declared field takes the spread value's own property when it has one (converted), otherwise the earlier value.
interface Patch { name?: string; size?: number; tags?: string[] }
interface Item { name: string; size?: number; tags: string[]; ok: boolean }

function getPath(data: unknown, keys: string[]): unknown {
  if (keys.length === 0) return data;
  const k = keys[0];
  if (data && typeof data === 'object' && k in data) return getPath((data as Record<string, unknown>)[k], keys.slice(1));
  return undefined;
}

function apply(base: Item, p: Patch): Item {
  return { ...base, ...p };
}
function withDefaults(p: Patch): Item {
  return { name: 'none', size: 1, tags: [], ...p, ok: false };
}

const p1: Patch = { size: 42 };
const p2 = JSON.parse('{"name":"b","tags":["x","y"]}') as Patch;
const p3: Patch = { name: 'c', size: undefined };
const p4 = JSON.parse('{"zzz":1,"name":"d"}') as Patch; // a key the target type does not declare stays on the object, as in Node
console.log(getPath(p1, ['size']), getPath(p2, ['name']));
const base: Item = { name: 'a', size: 7, tags: ['t'], ok: true };
for (const p of [p1, p2, p3, p4]) {
  const r = apply(base, p);
  console.log(r.name, r.size, r.tags.join('|'), r.ok, JSON.stringify(r));
  const d = withDefaults(p);
  console.log(d.name, d.size, d.tags.length, d.ok, JSON.stringify(d));
}
