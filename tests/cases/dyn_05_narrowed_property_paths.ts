// Test values of uncertain type taken from a dictionary: first use typeof to check a key, then directly call string or number methods on that key.
type Node = { [key: string]: unknown };

function describe(node: Node): string {
  let out = "";
  if (typeof node.$id === "string") {
    out += node.$id.startsWith("#") ? "anchor:" + node.$id.slice(1) : "id:" + node.$id.toUpperCase();
  }
  if (typeof node["size"] === "number") out += " size+1=" + (node["size"] + 1) + " fixed=" + node["size"].toFixed(1);
  if (typeof node.flag === "boolean" && node.flag) out += " flagged";
  if (Array.isArray(node.items)) out += " items=" + node.items.length;
  if (typeof node.title === "string" && node.title.length > 3) out += " title=" + node.title.trim();
  return out === "" ? "(nothing)" : out.trim();
}

console.log(describe({ $id: "#top", size: 2 }));
console.log(describe({ $id: "schema", flag: true, items: [1, "a", null] }));
console.log(describe({ $id: 5, size: "big", flag: false, title: "  padded  " }));
console.log(describe({}));
