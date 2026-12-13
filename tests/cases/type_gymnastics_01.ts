// Type gymnastics are computed by the checker inside a generic instantiation.
type Unwrap<T> = T extends Promise<infer U> ? U : T extends Array<infer E> ? E : T;
type Fields<T> = { [K in keyof T]: T[K] extends number ? string : T[K] };
function firstOf<T>(xs: T): Unwrap<T> { return (xs as unknown as Unwrap<T>[])[0]; }
console.log(firstOf([3, 4]) + 1, firstOf(["a"]).toUpperCase());
function stringify<T extends Record<string, unknown>>(o: T, keys: (keyof T & string)[]): Fields<{ n: number; s: string }> {
  return { n: String(o[keys[0]]), s: String(o[keys[1]]) };
}
console.log(JSON.stringify(stringify({ a: 1, b: "x" }, ["a", "b"])));
type Getter<T> = { [K in keyof T as `get${Capitalize<string & K>}`]: () => T[K] };
function getters<T extends { name: string; age: number }>(o: T): Getter<{ name: string; age: number }> {
  return { getName: () => o.name, getAge: () => o.age };
}
const g = getters({ name: "ann", age: 7 });
console.log(g.getName(), g.getAge() + 1);
function pick<T, K extends keyof T>(o: T, k: K): T[K] { return o[k]; }
console.log(pick({ x: 1, y: "z" }, "y").length, pick({ x: 1, y: "z" }, "x") * 2);
