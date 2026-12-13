// An enumerated object whose literal is not written in declaration order: for-in / Object.keys / values / entries follow the literal's order (object side table)
interface RO { space?: () => string; code?: () => string; heading?: () => string; link?: () => string; n?: number }
function names(r: RO): string {
  const out: string[] = [];
  for (const k in r) out.push(k);
  return out.join(",");
}
const a: RO = { heading: () => "h", code: () => "c", link: () => "l" };
const b: RO = { link: () => "l", space: () => "s" };
const c: RO = { space: () => "s", heading: () => "h" };
console.log(names(a), names(b), names(c));
const objs: RO[] = [];
for (let i = 0; i < 3; i++) objs.push(i % 2 ? { n: i, code: () => "x" } : { code: () => "y", n: i });
for (const o of objs) console.log(Object.keys(o).join(","), Object.values(o).length, Object.entries(o).map((e) => e[0]).join(","));
