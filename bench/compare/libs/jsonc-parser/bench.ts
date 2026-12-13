import { parse, parseTree, visit, format, applyEdits, stripComments, findNodeAtLocation, getNodeValue, type ParseError } from "./src/main.js";

// 造一份 ~40KB 的带注释 JSONC，parse / parseTree / visit / stripComments 各跑多遍，format 跑少几遍
const parts: string[] = [];
for (let i = 0; i < 300; i++) {
  parts.push(`  // item ${i}\n  "k${i}": { "id": ${i}, "name": "n${i}", "tags": ["a", "b", ${i % 7}], "ok": ${i % 2 === 0}, "v": ${i * 1.5}, },`);
}
const doc = "{\n" + parts.join("\n") + "\n}";
const t0 = Date.now();
let sum = 0;
let cnt = 0;
for (let r = 0; r < 60; r++) {
  const errs: ParseError[] = [];
  const v = parse(doc, errs);
  sum += v.k5.id + errs.length;
  const tree = parseTree(doc);
  const n = tree ? findNodeAtLocation(tree, ["k" + (r % 300), "v"]) : undefined;
  if (n) {
    sum += getNodeValue(n);
  }
  visit(doc, { onLiteralValue: () => { cnt++; } });
  sum += stripComments(doc).length;
}
let flen = 0;
for (let r = 0; r < 5; r++) {
  flen += applyEdits(doc, format(doc, undefined, { tabSize: 2, insertSpaces: true })).length;
}
console.log(sum, cnt, flen);
console.error("jsonc-parser", Date.now() - t0);
