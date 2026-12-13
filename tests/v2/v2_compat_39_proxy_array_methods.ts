// Array.prototype methods on a Proxy of an array (valtio's state): the generic algorithms through the proxy's traps.
const log: string[] = [];
const target: number[] = [1, 2, 3];
const p = new Proxy(target, {
  get(t, k, r) { if (typeof k === "string") log.push("get " + k); return Reflect.get(t, k, r); },
  set(t, k, v, r) { log.push("set " + String(k) + "=" + JSON.stringify(v)); return Reflect.set(t, k, v, r); },
  deleteProperty(t, k) { log.push("delete " + String(k)); return Reflect.deleteProperty(t, k); },
  has(t, k) { log.push("has " + String(k)); return Reflect.has(t, k); },
});
const step = (name: string, f: () => unknown) => {
  log.length = 0;
  let v: unknown;
  try { v = f(); } catch (e) { v = "throws " + (e as Error).message; }
  console.log(name, JSON.stringify(v), JSON.stringify(target), log.join("; "));
};
step("push", () => p.push(4, 5));
step("pop", () => p.pop());
step("shift", () => p.shift());
step("unshift", () => p.unshift(0));
step("splice", () => p.splice(1, 1, 9, 8));
step("reverse", () => p.reverse());
step("sort", () => p.sort((a, b) => a - b));
step("fill", () => p.fill(7, 3));
step("copyWithin", () => p.copyWithin(0, 2));
step("indexOf", () => p.indexOf(7));
step("includes", () => p.includes(8));
step("map", () => p.map((x) => x * 2));
step("filter", () => p.filter((x) => x > 7));
step("slice", () => p.slice(1, 3));
step("join", () => p.join("-"));
step("concat", () => p.concat([1]));
step("forEach", () => { let s = 0; p.forEach((x) => { s += x; }); return s; });
step("reduce", () => p.reduce((a, b) => a + b, 0));
step("find", () => p.find((x) => x === 8));
step("at", () => p.at(-1));
step("keys", () => [...p.keys()]);
step("spread", () => [...p]);
step("isArray", () => Array.isArray(p));
step("length=1", () => { p.length = 1; return p.length; });
// lastIndexOf; the change-array-by-copy methods and at / copyWithin on an array-like (copyWithin and toReversed crashed:
// a NULL array; on a Proxy their reads are a snapshot, not the spec's order of traps)
step("lastIndexOf", () => p.lastIndexOf(4));
const al: any = { length: 4, 0: "a", 1: "b", 3: "d" };
console.log(JSON.stringify(Array.prototype.copyWithin.call(al, 0, 2)), JSON.stringify(Array.prototype.at.call(al, -1)));
const AP: any = Array.prototype;
console.log(JSON.stringify(AP.toReversed.call(al)), JSON.stringify(AP.toSorted.call(al)),
  JSON.stringify(AP.toSpliced.call(al, 1, 1)), JSON.stringify(AP.with.call(al, 1, "z")));
try { AP.copyWithin.call(null, 0); } catch (e) { console.log((e as Error).constructor.name); }
