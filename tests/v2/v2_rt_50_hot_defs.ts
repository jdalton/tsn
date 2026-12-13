// a callback that calls a captured value the solve holds as unknown (an option's function or a default arrow,
// predict_hot.rs `Defs`): the arrow counts as run by the loop (heat only) — both arms, an option that is not a function,
// a getter on the options and on the compared nodes, a throw out of the comparator.
type N = { value: unknown; k: number };
function isScalar(x: any): boolean { return !!x && typeof x === "object" && x.k === 1; }
function includes(opts: any, items: { key: N }[], search: N): boolean {
  const { uniqueKeys } = opts;
  if (uniqueKeys === false) return false;
  const isEqual = typeof uniqueKeys === "function" ? uniqueKeys : (a: N, b: N) => a === b || (isScalar(a) && isScalar(b) && a.value === b.value);
  return items.some(pair => isEqual(pair.key, search));
}
const items: { key: N }[] = [];
for (let i = 0; i < 40; i++) items.push({ key: { value: "k" + i, k: 1 } });
items.push({ key: { get value() { return "g"; }, k: 1 } as any });
const out: string[] = [];
const optsList: any[] = [{}, { uniqueKeys: false }, { uniqueKeys: (a: N, b: N) => String(a.value).length === String(b.value).length },
  { uniqueKeys: "yes" }, { get uniqueKeys() { return undefined; } }];
for (const o of optsList) {
  let n = 0;
  for (let r = 0; r < 300; r++) if (includes(o, items, { value: r % 50 === 7 ? "g" : "k" + (r % 50), k: 1 })) n++;
  out.push(String(n));
}
try { includes({ uniqueKeys: () => { throw new Error("cmp"); } }, items, { value: 1, k: 1 }); } catch (e) { out.push((e as Error).message); }
let m = 0;
const plain = { value: "k3", k: 2 };
for (let r = 0; r < 100; r++) if (includes({}, items, plain)) m++;
out.push("plain " + m);
console.log(out.join(" "));
