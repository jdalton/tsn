// Library perf gate (bench/libs): jsonc-parser parse / parseTree / visit / format on a generated ~300 KB JSONC document.
import { parse, parseTree, visit, format, applyEdits, type ParseError } from './src-tsn/src/main.js';

const parts: string[] = ['{\n  // generated\n  "items": ['];
for (let i = 0; i < 2500; i++) {
  parts.push((i ? ',' : '') + '\n    { "id": ' + i + ', "name": "item \\u00e9 ' + i + '", /* c */ "price": ' + (i * 1.25) + ', "tags": ["x", "y' + (i % 9) + '"], "ok": ' + (i % 3 === 0) + ', "n": null, }');
}
parts.push('\n  ],\n  "end": true,\n}\n');
const doc = parts.join('');
let acc = 0;
for (let r = 0; r < 6; r++) {
  const errs: ParseError[] = [];
  const v = parse(doc, errs, { allowTrailingComma: true }) as { items: { id: number }[] };
  acc += v.items.length + v.items[r * 10].id + errs.length;
  const t = parseTree(doc, [], { allowTrailingComma: true });
  acc += t ? t.children!.length : 0;
  let props = 0;
  visit(doc, { onObjectProperty: () => { props++; } }, { allowTrailingComma: true });
  acc += props;
}
const f = applyEdits(doc, format(doc, undefined, { tabSize: 2, insertSpaces: true }));
console.log('jsonc', doc.length, acc, f.length);
