type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };
function cloneObject(base: object): Record<string, JsonValue> {
  const result = Object.create(Object.getPrototypeOf(base)) as Record<string, JsonValue>;
  result.a = 1;
  result.b = [true, "x"];
  return result;
}
const src = JSON.parse('{"q":1}') as object;
const c = cloneObject(src);
console.log(JSON.stringify(c), Object.keys(c).length, Object.getPrototypeOf(c) === Object.prototype);
function shallowCopy(value: Record<string, JsonValue>): Record<string, JsonValue> {
  return Object.getPrototypeOf(value) === null ? (Object.create(null) as Record<string, JsonValue>) : { ...value };
}
console.log(JSON.stringify(shallowCopy({ x: 1, y: "z" })));
