const links: Record<string, { href: string }> = {};
const toks: any[] = [{ tag: "a", href: "/a" }, { tag: 3, href: "/3" }, { tag: "a", href: "/dup" }];
for (const t of toks) {
  if (!links[t.tag]) links[t.tag] = { href: t.href };
  else console.log("dup", t.tag);
}
console.log(JSON.stringify(links), Object.keys(links).length);
