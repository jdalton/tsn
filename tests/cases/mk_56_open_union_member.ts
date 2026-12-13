// The fallback Generic in a discriminated union (with [k: string]: any) enters the group; the group's fields also contain Token[] (the recursive union counts as a group, not a dynamic value)
interface Generic { [index: string]: any; type: string; raw: string; tokens?: Token[] }
interface Text { type: "text"; raw: string; text: string; tokens?: Token[] }
interface ListItem { type: "list_item"; raw: string; tokens: Token[] }
interface List { type: "list"; raw: string; items: ListItem[] }
type Token = Text | List | ListItem | Generic;
function walk(ts: Token[]): number {
  let n = 0;
  for (const t of ts) {
    n++;
    if (t.type === "list") n += walk((t as List).items);
  }
  return n;
}
const toks: Token[] = [{ type: "text", raw: "a", text: "A" }, { type: "list", raw: "b", items: [{ type: "list_item", raw: "c", tokens: [] }] }];
console.log(walk(toks));
const g = toks[1] as Generic;
for (const k of ["items", "raw", "nope"]) console.log(g.type, k, g[k] === undefined);
