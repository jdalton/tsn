// date-fns transpose's isConstructor: typeof c === "function" && c.prototype?.constructor === c.
// Arrow functions have no prototype; elsewhere in the program a function declaration is used as a value (helper), which does not affect the judgment about the arrow function.
function isCtor(c: unknown): boolean {
  return typeof c === "function" && c.prototype?.constructor === c;
}
function helper(x: number) { return x + 1; }
const table = { h: helper, g: function (x: number) { return x - 1; } };
const arrow = (x: number) => x * 2;
const obj = { m(x: number) { return x; } };
console.log(isCtor(arrow), isCtor(3), isCtor(obj.m), isCtor("s"), table.h(1), table.g(1));
