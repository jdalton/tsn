// Same as above, the union member without a discriminant field is written again elsewhere as the same type literal (fuse.js: toJSON's return type and parseIndex's parameter each write it once
// `{ keys, records }`): the group has two members that look the same and both lack format
interface Compact { format: "compact"; version: 1; keys: readonly string[]; values: string[] }
function save(): { keys: readonly string[]; records: number[] } {
  return { keys: ["a", "b"], records: [1, 2, 3] };
}
function load(data: { keys: readonly string[]; records: number[] } | Compact): string {
  const { format } = data as any;
  if (format === undefined) {
    const l = data as { keys: readonly string[]; records: number[] };
    return "legacy " + l.keys.join(",") + " " + l.records.length;
  }
  const c = data as Compact;
  return "compact v" + c.version + " " + c.keys.join(",") + " " + c.values.join("|");
}
const saved = save();
console.log(JSON.stringify(saved));
console.log(load(JSON.parse(JSON.stringify(saved))));
console.log(load(JSON.parse('{"format":"compact","version":1,"keys":["k"],"values":["x","y"]}')));
console.log(load(saved));
