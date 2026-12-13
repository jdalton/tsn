interface Exts { block?: string[]; inline?: string[]; n: number }
const ex: Exts = { n: 0 };
const adds: { level: "block" | "inline"; name: string }[] = [{ level: "block", name: "a" }, { level: "inline", name: "b" }, { level: "block", name: "c" }];
for (const a of adds) {
  const cur = ex[a.level];
  if (cur) cur.unshift(a.name);
  else ex[a.level] = [a.name];
}
console.log(ex.block?.join(","), ex.inline?.join(","), ex.n);
