// Testing self-referential types: a tree with an array of child nodes, output, parsed back, traversed, modified, and output again.
interface TreeNode { name: string; size: number; children: TreeNode[] }

function leaf(name: string, size: number): TreeNode {
  return { name: name, size: size, children: [] };
}
function dir(name: string, children: TreeNode[]): TreeNode {
  return { name: name, size: 0, children: children };
}

function totalSize(n: TreeNode): number {
  let t = n.size;
  for (const c of n.children) t += totalSize(c);
  return t;
}
function countNodes(n: TreeNode): number {
  let k = 1;
  for (const c of n.children) k += countNodes(c);
  return k;
}
function paths(n: TreeNode, prefix: string, out: string[]): void {
  const here = prefix + "/" + n.name;
  if (n.children.length === 0) out.push(here + ":" + n.size);
  for (const c of n.children) paths(c, here, out);
}
function depthOf(n: TreeNode): number {
  let d = 0;
  for (const c of n.children) d = Math.max(d, depthOf(c));
  return d + 1;
}

const root = dir("root", [
  leaf("readme", 12),
  dir("src", [leaf("main", 300), leaf("util", 45), dir("deep", [dir("deeper", [leaf("x", 1)])])]),
  dir("empty", []),
  leaf("license", 7),
]);

const text = JSON.stringify(root);
console.log(text);
console.log(totalSize(root), countNodes(root), depthOf(root));

const back = JSON.parse(text) as TreeNode;
const list: string[] = [];
paths(back, "", list);
console.log(list.join(" "));
console.log(totalSize(back), countNodes(back), depthOf(back), JSON.stringify(back) === text);

back.children[1].children.push(leaf("added", 1000));
back.children[2].children.push(dir("nested", [leaf("n", 5)]));
back.name = "copy";
console.log(totalSize(root), totalSize(back), countNodes(back), root.name, back.name);
console.log(JSON.stringify(back.children[2], null, 2));

function mirror(n: TreeNode): TreeNode {
  const kids: TreeNode[] = [];
  for (let i = n.children.length - 1; i >= 0; i--) kids.push(mirror(n.children[i]));
  return { name: n.name, size: n.size, children: kids };
}
const m = mirror(root);
console.log(JSON.stringify(m.children.map((c) => c.name)), JSON.stringify(mirror(m)) === text);

const dyn: unknown = JSON.parse(text);
function dynCount(v: unknown): number {
  if (typeof v !== "object" || v === null) return 0;
  const rec = v as Record<string, unknown>;
  const kids = rec["children"];
  let k = 1;
  if (Array.isArray(kids)) for (const c of kids) k += dynCount(c);
  return k;
}
console.log(dynCount(dyn));

let chainText = '{"name":"end","size":1,"children":[]}';
for (let i = 0; i < 50; i++) chainText = '{"name":"n' + i + '","size":' + i + ',"children":[' + chainText + "]}";
const chain = JSON.parse(chainText) as TreeNode;
console.log(depthOf(chain), totalSize(chain), countNodes(chain), JSON.stringify(chain).length === chainText.length);
