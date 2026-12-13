// Testing JSON.parse strings: various escapes, \u escapes, surrogate pairs, non-ASCII text, and how they are written when output again.
const texts: string[] = [
  '""', '"a"', '"hello world"',
  '"quote: \\" end"', '"backslash: \\\\ end"', '"slash: \\/ end"',
  '"tab:\\t|"', '"newline:\\n|"', '"cr:\\r|"', '"bs:\\b|"', '"ff:\\f|"',
  '"\\u0041\\u0042\\u0043"', '"\\u00e9"', '"\\u00E9"', '"\\u4e2d\\u6587"', '"\\ud83d\\ude00"', '"\\u0000"', '"\\u001f"', '"\\u007f"',
  '"caf\u00e9"', '"\u4e2d\u6587\u5b57\u7b26"', '"emoji \ud83d\ude00 here"', '"mixed \\u00e9 and \u00e9"',
  '"a\\"b\\\\c\\/d\\be\\ff\\ng\\rh\\ti"', '"/"', '"\\\\n is not a newline"',
  '"   leading and trailing   "', '"{\\"nested\\":\\"json\\"}"', '"[1,2,3]"',
];
for (const t of texts) {
  const v: string = JSON.parse(t);
  console.log(JSON.stringify(v), "|", JSON.stringify([v]), "|", JSON.stringify({ k: v }));
}

const plain: string = JSON.parse('"line1\\nline2\\ttabbed"');
console.log(plain);
console.log(plain.length, plain.split("\n").length, plain.indexOf("\t"));

const inner: string = JSON.parse('"{\\"a\\":[1,2,{\\"b\\":\\"c\\"}]}"');
console.log(inner);
const again: unknown = JSON.parse(inner);
console.log(JSON.stringify(again));

const keys: Record<string, number> = JSON.parse('{"plain":1,"with space":2,"qu\\"ote":3,"new\\nline":4,"\\u00e9":5,"\u4e2d":6,"":7}');
for (const k of Object.keys(keys)) console.log(JSON.stringify(k), keys[k]);
console.log(JSON.stringify(keys));
