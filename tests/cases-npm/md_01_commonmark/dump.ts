// Print an mdast tree with every field mdast-util-from-markdown (+ gfm, math) sets, in a fixed order, one node per line.
// (JSON.stringify of the whole tree would also compare key insertion order, which no caller depends on.)
import type { Nodes } from "mdast";

function pos(n: Nodes): string {
  const p = n.position;
  if (p === undefined) return "-";
  return `${p.start.line}:${p.start.column}(${p.start.offset})-${p.end.line}:${p.end.column}(${p.end.offset})`;
}

function str(v: string | null | undefined): string {
  return v === undefined ? "undef" : v === null ? "null" : JSON.stringify(v);
}

export function dump(n: Nodes, depth: number, out: string[]): void {
  let s = "  ".repeat(depth) + n.type + " " + pos(n);
  switch (n.type) {
    case "text": case "inlineCode": case "html": s += " value=" + str(n.value); break;
    case "code": s += " lang=" + str(n.lang) + " meta=" + str(n.meta) + " value=" + str(n.value); break;
    case "heading": s += " depth=" + n.depth; break;
    case "list": s += " ordered=" + n.ordered + " start=" + n.start + " spread=" + n.spread; break;
    case "listItem": s += " spread=" + n.spread + " checked=" + n.checked; break;
    case "link": s += " url=" + str(n.url) + " title=" + str(n.title); break;
    case "image": s += " url=" + str(n.url) + " title=" + str(n.title) + " alt=" + str(n.alt); break;
    case "definition": s += " id=" + str(n.identifier) + " label=" + str(n.label) + " url=" + str(n.url) + " title=" + str(n.title); break;
    case "linkReference": case "imageReference":
      s += " id=" + str(n.identifier) + " label=" + str(n.label) + " ref=" + n.referenceType;
      if (n.type === "imageReference") s += " alt=" + str(n.alt);
      break;
    default: break;
  }
  out.push(s);
  if ("children" in n) {
    for (const c of n.children) dump(c, depth + 1, out);
  }
}
