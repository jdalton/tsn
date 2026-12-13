// Chains of three or more + pieces are built with one allocation (codegen/concat.rs), also when a piece may be undefined at run time:
// an index read out of range, a string parameter that is passed such a read, a dictionary key that is absent. Each must print "undefined" like Node.
const hex: string[] = [];
for (let i = 0; i < 16; i++) hex.push(i.toString(16) + "!");
function stringify(arr: Uint8Array, off = 0): string {
  return (hex[arr[off + 0]] + hex[arr[off + 1]] + "-" + hex[arr[off + 2]] + hex[arr[off + 3]]).toUpperCase();
}
console.log(stringify(new Uint8Array([1, 2, 3, 15])));
console.log(stringify(new Uint8Array([1, 2, 30, 15])));
function join3(a: string, b: string, c: string): string { return a + "/" + b + "/" + c; }
const parts = ["x", "y"];
console.log(join3(parts[0], parts[1], "z"));
console.log(join3("p", "q", "r"));
const dict: Record<string, string> = { a: "A" };
console.log(dict["a"] + "," + dict["b"] + "," + dict["a"]);
let n = 0;
function bump(): string { n++; return "#" + n; }
console.log(bump() + hex[99] + bump() + "." + bump());
const s = "héllo😀";
console.log(s[1] + s[5] + s[6] + s[9] + "|" + s.length);
let acc = "";
for (let i = 0; i < 4; i++) acc += parts[i] + "," + i;
console.log(acc);
console.log(`${parts[0]}-${parts[1]}` + parts[5] + 7 + true);
