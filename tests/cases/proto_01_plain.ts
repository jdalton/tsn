function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}
function isPlainArray(value: unknown): boolean {
  return Array.isArray(value) && Object.getPrototypeOf(value) === Array.prototype;
}
class Point {
  x = 1;
}
class Point3 extends Point {
  z = 2;
}
const vals: unknown[] = [{ a: 1 }, [1, 2], "s", 3, new Point(), JSON.parse('{"q":[1]}'), JSON.parse("[1,2]"), new Error("e"), /re/, null, true];
for (const v of vals) console.log(isPlainObject(v), isPlainArray(v));
const p3: Point = new Point3();
console.log(Object.getPrototypeOf(p3) === Object.getPrototypeOf(new Point3()), Object.getPrototypeOf(p3) === Object.getPrototypeOf(new Point()));
console.log(Object.getPrototypeOf(Object.getPrototypeOf(p3)) === Object.getPrototypeOf(new Point()));
console.log(Object.getPrototypeOf([1]) === Array.prototype, Object.getPrototypeOf({ a: 1 }) === Object.prototype, Object.getPrototypeOf("x") === String.prototype);
console.log(Object.getPrototypeOf(Array.prototype) === Object.prototype, Object.getPrototypeOf(Object.prototype) === null);
console.log(Reflect.getPrototypeOf(new Map<string, number>()) === Map.prototype, Object.getPrototypeOf(new Set<number>()) === Map.prototype);
const rec: Record<string, number> = { a: 1 };
console.log(Object.getPrototypeOf(rec) === Object.prototype, Object.getPrototypeOf(() => 1) === Function.prototype);
