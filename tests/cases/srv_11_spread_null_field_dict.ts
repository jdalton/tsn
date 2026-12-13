// A field that is always null is an own property: spreading such an object into a dictionary keeps the key (was silently dropped).
const a = { x: 1, n: null };
const r: Record<string, unknown> = { ...a, k: 2 };
console.log(JSON.stringify(r), Object.keys(r).join(","), "n" in r, r.n === null);
const fixture = { name: "Alice", status: "online", role: null, description: "example agent" };
const wide: { [k: string]: string | null } = { ...fixture };
console.log(JSON.stringify(wide), Object.entries(wide).length);
// an undefined-only field that the type declares (not optional) is an own key too (minisearch's defaultOptions)
const defaults = { idField: "id", fields: undefined, limit: 3 };
const opts: Record<string, unknown> = { ...defaults, limit: 5 };
console.log(Object.keys(opts).join(","), "fields" in opts, opts.fields === undefined, JSON.stringify(opts));
