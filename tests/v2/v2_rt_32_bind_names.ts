// "bound <name>" of bind in a loop: the same name string, names of equal length, renamed functions, non-ASCII and empty names
function alpha() { return 1; }
function bravo() { return 2; }
const anon = [() => 3][0];
const names: string[] = [];
for (let i = 0; i < 200; i++) {
  const f = i % 3 === 0 ? alpha : i % 3 === 1 ? bravo : anon;
  names.push(f.bind(null).name);
}
const counts: Record<string, number> = {};
for (const n of names) counts[n] = (counts[n] ?? 0) + 1;
console.log(JSON.stringify(counts));
const g = function () {};
for (const nm of ["x", "xy", "yx", "héllo", "日本", "", "a".repeat(200), "café"]) {
  Object.defineProperty(g, "name", { value: nm, configurable: true });
  const b1 = g.bind(null), b2 = g.bind(null).bind(null);
  console.log(JSON.stringify(b1.name), JSON.stringify(b2.name).length);
}
Object.defineProperty(g, "name", { value: 42, configurable: true });
console.log(JSON.stringify(g.bind(null).name));
