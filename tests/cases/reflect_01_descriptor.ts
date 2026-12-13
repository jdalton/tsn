const DATA_DESCRIPTOR: PropertyDescriptor = {
  value: undefined,
  writable: true,
  enumerable: true,
  configurable: true,
};
function defineData(target: object, key: PropertyKey, value: unknown): void {
  DATA_DESCRIPTOR.value = value;
  Object.defineProperty(target, key, DATA_DESCRIPTOR);
  DATA_DESCRIPTOR.value = undefined;
}
function ownData(value: object, field: string): unknown {
  const own = Object.getOwnPropertyDescriptor(value, field);
  return own?.enumerable === true ? own.value : undefined;
}
function dataProperty(value: object, key: string): string {
  const descriptor = Object.getOwnPropertyDescriptor(value, key);
  if (descriptor === undefined || !descriptor.enumerable || !("value" in descriptor)) return "refuse " + key;
  return "ok " + key;
}
function check(value: unknown): boolean {
  if (value === null || typeof value === "string" || typeof value === "boolean") return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (Array.isArray(value)) {
    if (Object.getPrototypeOf(value) !== Array.prototype) return false;
    const keys = Reflect.ownKeys(value);
    if (keys.length !== value.length + 1 || keys.some((key) => typeof key !== "string")) return false;
    for (let index = 0; index < value.length; index++) {
      const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
      if (descriptor === undefined || !descriptor.enumerable || !("value" in descriptor) || !check(descriptor.value)) return false;
    }
    return true;
  }
  if (typeof value !== "object" || value === null) return false;
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) return false;
  for (const key of Reflect.ownKeys(value)) {
    if (typeof key === "symbol") return false;
    const d = Object.getOwnPropertyDescriptor(value, key)!;
    if (!d.enumerable || !("value" in d) || !check(d.value)) return false;
  }
  return true;
}
const parsed: unknown = JSON.parse('{"b":1,"a":[1,"x",null,{"c":true}],"2":0,"1":{"u":null}}');
console.log(check(parsed), check(JSON.parse("[1,2,[3]]")), check(JSON.parse('{"n":[1,{"m":"z"}]}')));
const obj = JSON.parse('{"x":1}') as object;
console.log(String(ownData(obj, "x")), String(ownData(obj, "y")), dataProperty(obj, "x"), dataProperty(obj, "y"));
const arr = JSON.parse("[10,20]") as object;
console.log(String(ownData(arr, "1")), String(ownData(arr, "length")), dataProperty(arr, "length"), dataProperty(arr, "0"));
defineData(obj, "z", 5);
defineData(obj, "x", "changed");
defineData(arr, 2, 30);
console.log(JSON.stringify(obj), JSON.stringify(arr), Reflect.ownKeys(obj).join(","), Reflect.ownKeys(arr).join(","));
const und = JSON.parse('{"k":null}') as Record<string, unknown>;
und.k = undefined;
console.log(dataProperty(und, "k"));
