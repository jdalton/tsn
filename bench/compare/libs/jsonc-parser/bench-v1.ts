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
  const id5: number = v.k5.id;
  sum += id5 + errs.length;
  const tree = parseTree(doc);
  const n = tree ? findNodeAtLocation(tree, ["k" + (r % 300), "v"]) : undefined;
  if (n) {
    const nv: number = getNodeValue(n);
    sum += nv;
  }
  visit(doc, { onLiteralValue: () => { cnt++; } });
  const sl = stripComments(doc).length;
  sum += sl;
}
let flen = 0;
for (let r = 0; r < 5; r++) {
  const fl = applyEdits(doc, format(doc, undefined, { tabSize: 2, insertSpaces: true })).length;
  flen += fl;
}
console.log(sum, cnt, flen);
console.error("jsonc-parser", Date.now() - t0);
