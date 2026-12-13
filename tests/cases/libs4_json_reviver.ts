// JSON.parse(text, reviver): post-order, keys whose reviver returns undefined are deleted, and the outermost value is called with "" (destr's jsonParseTransform)
function drop(key: string, value: any): any {
  if (key === "__proto__" || (key === "constructor" && value && typeof value === "object" && "prototype" in value)) {
    console.log("drop", key);
    return;
  }
  return value;
}
const seen: string[] = [];
const v = JSON.parse('{"a":1,"b":[1,{"c":2}],"__proto__":{"x":1},"constructor":{"prototype":1},"d":{"e":"f"}}', (k: string, val: any) => {
  seen.push(k);
  return drop(k, val);
});
console.log(JSON.stringify(v), seen.join(","));
console.log(JSON.stringify(JSON.parse('[1,2,{"n":3}]', (k, val) => (typeof val === "number" ? val * 10 : val))));
console.log(JSON.stringify(JSON.parse('{"x":"1","y":{"z":"22"}}', function (k: string, val: any) { return typeof val === "string" ? Number(val) : val; })));
console.log(JSON.parse("5", (k, val) => (k === "" ? val + 1 : val)), JSON.parse('"s"', drop));
console.log(JSON.stringify(JSON.parse('{"2":"b","1":"a","z":0}', (k, val) => (k === "z" ? undefined : val))));
