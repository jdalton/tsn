// Testing whitespace in input: various spaces, tabs, and newlines mixed in at various positions; text output with indentation parses back to the same as the original.
const messy = ' \t\r\n{ \n "a" \t:\r\n [ 1 ,\t2 , { "b" : null } ] ,\n\n"c":"  keep  inner  spaces  "\t,"d" : { } , "e":[ ]\n}\r\n ';
const v: unknown = JSON.parse(messy);
console.log(JSON.stringify(v));

const compact = '{"name":"n","list":[1,[2,[3,[]]],{"k":{}}],"obj":{"x":{"y":{"z":"deep"}}},"t":true,"f":false,"nil":null,"num":-1.5e-3}';
const parsed: unknown = JSON.parse(compact);
for (const indent of [0, 1, 2, 3, 8]) {
  const text = JSON.stringify(parsed, null, indent);
  const again: unknown = JSON.parse(text);
  console.log(indent, text.length, text.split("\n").length, JSON.stringify(again) === compact);
}
for (const indent of ["\t", " ", "    ", "ab", "\n", "\r\n", " \t "]) {
  const text = JSON.stringify(parsed, null, indent);
  console.log(JSON.stringify(indent), text.length, text.split("\n").length);
}
for (const indent of ["\t", " ", "    ", "\n", " \t "]) {
  const text = JSON.stringify(parsed, null, indent);
  console.log(JSON.stringify(JSON.parse(text)) === compact);
}

console.log(JSON.stringify(parsed, null, 2));

const lines = ["[", "  1,", "", "  2", "", "]"];
console.log(JSON.stringify(JSON.parse(lines.join("\n"))), JSON.stringify(JSON.parse(lines.join("\r\n"))), JSON.stringify(JSON.parse(lines.join("\t"))));

const padded: number[] = [];
for (const t of [" 1", "2 ", "\n3\n", "\t4\t", "\r\n5\r\n", "  6  "]) padded.push(JSON.parse(t) as number);
console.log(padded.join(","));

function tryParse(t: string): string {
  try {
    return JSON.stringify(JSON.parse(t));
  } catch (e) {
    return "error";
  }
}
// Only space, tab, newline, and carriage return count as whitespace; the others (form feed, vertical tab, non-breaking space) do not
console.log(tryParse("\f1"), tryParse("1\v"), tryParse("\u00a01"), tryParse("\ufeff1"), tryParse(" \t\n\r1"), tryParse("[1,\f2]"));
