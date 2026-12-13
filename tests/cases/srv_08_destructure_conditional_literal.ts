// the other a typed struct. The binding pattern is not a destination type: the literal must be built as the other branch's
// struct (or its own), not as the pattern's implied { descendants: any; rootLeadsGroup: any }.
interface Entry { pid: number; pgid: number; command: string }
interface Snapshot { descendants: Entry[]; rootLeadsGroup: boolean; at: number }
function run(snapshot: readonly Entry[] | Snapshot, rootPid: number): number {
  const { descendants, rootLeadsGroup } = Array.isArray(snapshot)
    ? { descendants: snapshot as readonly Entry[], rootLeadsGroup: false }
    : snapshot as Snapshot;
  let n = 0;
  if (rootLeadsGroup) n += 1 + descendants.filter((e) => e.pgid === rootPid).length;
  for (const e of descendants) n += e.pid;
  return n;
}
const es: Entry[] = [{ pid: 10, pgid: 1, command: "a" }, { pid: 20, pgid: 2, command: "b" }];
console.log(run(es, 1));
console.log(run({ descendants: es, rootLeadsGroup: true, at: 5 }, 1));
const flag = es.length > 1;
const [first, second] = flag ? [1, "x"] as const : [2, "y"] as const;
console.log(first + 1, second.toUpperCase());
function opts(o?: { a: number; b: string }) {
  const { a, b } = o ? o : { a: 7, b: "seven" };
  console.log(a.toFixed(1), b.length);
}
opts(); opts({ a: 2, b: "two" });
class Snap {
  extra = "x";
  constructor(d: number[], l: boolean) { this.descendants = d; this.lead = l; }
  descendants: number[];
  lead: boolean;
}
function g2(o: Snap | number[]) {
  const { descendants, lead } = Array.isArray(o) ? { descendants: o, lead: false } : o;
  console.log(descendants.length, lead);
}
g2([1, 2]); g2(new Snap([1], true));
interface P { name: string; tags?: string[]; n: number }
function h(p: P | undefined) {
  const { name, tags = [] } = p ? p : { name: "anon" };
  console.log(name.toUpperCase(), tags.join(","));
}
h(undefined); h({ name: "z", tags: ["a"], n: 1 });
