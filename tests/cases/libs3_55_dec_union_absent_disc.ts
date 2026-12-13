// Decoding a dynamic value (the result of JSON.parse) into a union of two object types: only one has the literal field format (fuse.js's parseIndex)
interface Legacy { keys: string[]; records: number[] }
interface Compact { format: "compact"; version: 1; keys: string[]; values: string[] }
function load(data: Legacy | Compact): string {
  const { format } = data as any;
  if (format === undefined) {
    const l = data as Legacy;
    return "legacy " + l.keys.join(",") + " " + l.records.length;
  }
  const c = data as Compact;
  return "compact v" + c.version + " " + c.keys.join(",") + " " + c.values.join("|");
}
console.log(load(JSON.parse('{"keys":["a","b"],"records":[1,2,3]}')));
console.log(load(JSON.parse('{"format":"compact","version":1,"keys":["k"],"values":["x","y"]}')));
