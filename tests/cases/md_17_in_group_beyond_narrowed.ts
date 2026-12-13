// `'children' in value` where a type guard narrowed `unknown` to a union that lacks the value's real variant (mdast-util-to-string's
// `node(value): value is Nodes` on from-markdown's `{ type: 'fragment', children: [] }`, which shares the union struct of `Fragment | Nodes`):
// the check is by the value's real variant, as in JS.
interface Text { type: "text"; value: string }
interface Paragraph { type: "paragraph"; children: Text[] }
type Nodes = Text | Paragraph;
interface Fragment { type: "fragment"; children: Nodes[] }
function node(value: unknown): value is Nodes { return Boolean(value && typeof value === "object"); }
function one(value: unknown): string {
  if (node(value)) {
    if ("value" in value) return value.value;
    if ("children" in value) return value.children.map(one).join("");
  }
  return "";
}
const stack: Array<Fragment | Nodes> = [{ type: "fragment", children: [{ type: "text", value: "ab" }, { type: "paragraph", children: [{ type: "text", value: "c" }] }] }];
console.log(JSON.stringify(one(stack[0])), JSON.stringify(one(stack.pop())));
