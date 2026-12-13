// expect-error: error[TSN2013]: JSON.stringify: some values of object type { x, y } are copied from objects of another type (in Node they are still the original objects: extra fields and key order follow the original); output as JSON is not supported yet
// Use an object with more fields as a type with fewer fields, then output: Node outputs the original object, extra fields included.
interface A { x: number; y: number }
interface B { x: number; y: number; z: number }
const b: B = { x: 1, y: 2, z: 3 };
function show(a: A): string {
  return JSON.stringify(a);
}
console.log(show(b));
