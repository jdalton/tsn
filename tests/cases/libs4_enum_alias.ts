// tsn-node-flags: --experimental-transform-types
// Enum aliases (parse5's const $ = TAG_ID), string enums used as dictionary keys
enum TAG_ID { UNKNOWN, A, B, DIV }
enum NS { HTML = "http://www.w3.org/1999/xhtml", SVG = "http://www.w3.org/2000/svg" }
const $ = TAG_ID;
const SPECIAL: Record<NS, Set<TAG_ID>> = {
  [NS.HTML]: new Set([$.A, $.DIV]),
  [NS.SVG]: new Set([$.B]),
};
const names = new Map<string, TAG_ID>([["a", $.A], ["div", TAG_ID.DIV]]);
function id(s: string): TAG_ID { return names.get(s) ?? TAG_ID.UNKNOWN; }
console.log(id("a"), id("div"), id("x"), SPECIAL[NS.HTML].has(id("div")), SPECIAL[NS.SVG].has($.A), $[2]);
