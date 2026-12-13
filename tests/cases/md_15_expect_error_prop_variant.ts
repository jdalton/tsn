// A union-struct object literal with one property under `// @ts-expect-error` (mdast-util-from-markdown's enter:
// `node.position = { start: point(token.start), // @ts-expect-error: `end` will be patched later.  end: undefined }`):
// the variant is picked without that property's value type.
interface Point { line: number; column: number }
interface Position { start: Point; end: Point }
interface PositionLike { start?: Point | null | undefined; end?: Point | null | undefined; note?: string | undefined }
function show(v: Position | PositionLike | Point | null | undefined): string {
  if (!v) return "-";
  if ("start" in v) return (v.start ? v.start.line : "?") + "-" + (v.end ? v.end.line : "?");
  if ("line" in v) return "point " + v.line;
  return "";
}
interface Node { type: string; position?: Position | undefined }
const node: Node = { type: "text" };
node.position = {
  start: { line: 1, column: 1 },
  // @ts-expect-error: `end` will be patched later.
  end: undefined
};
const pos = node.position!;
console.log(show(pos), pos.end === undefined);
pos.end = { line: 3, column: 2 };
console.log(show(node.position), show({ line: 7, column: 1 }), show(null));
