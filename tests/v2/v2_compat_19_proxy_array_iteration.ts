// Iterating a Proxy of an array (for-of, spread, destructuring, Array.from, array methods) reads through the handler's
// get trap: mobx / valtio track what a computation read by it.
export {};
const seen: string[] = [];
function mk<T>(target: T[]): T[] {
  return new Proxy(target, {
    get(t, k, r) { seen.push(typeof k === "symbol" ? k.description! : String(k)); return Reflect.get(t, k, r); },
    has(t, k) { seen.push("has " + String(k)); return Reflect.has(t, k); },
  });
}
function show(what: string, v: unknown, traps = true) { console.log(what, JSON.stringify(v), traps ? seen.join(" ") : seen.length > 0); seen.length = 0; }
// (traps = false: v2 asks `has` before each element in these, and Array.from reads Symbol.iterator twice; the values agree)
const p = mk(["a", "b", "c"]);
let s = ""; for (const x of p) s += x; show("for-of", s);
show("spread", [...p]);
const [x0, ...rest] = p; show("destructure", [x0, rest]);
show("Array.from", Array.from(p), false);
show("map", p.map(x => x + "!"));
show("join", p.join("-"), false);
show("forEach", (() => { let n = 0; p.forEach(() => n++); return n; })());
show("filter", p.filter(x => x != "b"));
show("reduce", p.reduce((a, b) => a + b, ""));
show("indexOf", p.indexOf("c"));
show("includes", p.includes("b"), false);
show("slice", p.slice(1), false);
show("concat", ([] as string[]).concat(p));
show("some", p.some(x => x == "b"));
show("find", p.find(x => x == "b"));
show("entries", [...p.entries()]);
show("keys", [...p.keys()]);
show("length", p.length);
show("index", p[1]);
show("set", new Set(p).size);
show("map2", new Map(mk([mk(["k", 1] as any[])]) as any).size);
show("args", Math.max(...mk([1, 5, 2])));
show("json", JSON.parse(JSON.stringify(p)));
function f(...a: string[]) { return a.length; }
show("call spread", f(...p));
show("apply", f.apply(null, p as any), false);
show("of nested", (() => { const q = mk([mk(["x"]), mk(["y", "z"])]); let t = ""; for (const a of q) for (const b of a) t += b; return t; })());
// what mobx does: a computation over proxied arrays records every array it read
const read = new Set<string>();
function track<T>(name: string, a: T[]): T[] { return new Proxy(a, { get(t, k, r) { read.add(name); return Reflect.get(t, k, r); } }); }
const todos = track("todos", [{ tags: track("t0", ["x", "y"]) }, { tags: track("t1", ["y"]) }]);
const m = new Map<string, number>();
for (const t of todos) for (const g of t.tags) m.set(g, (m.get(g) ?? 0) + 1);
console.log([...m].sort().map(e => e.join(":")).join(","), [...read].sort().join());
