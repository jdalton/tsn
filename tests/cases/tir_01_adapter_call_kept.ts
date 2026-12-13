// Changing a function value's representation (a function returning null passed to a position returning unknown): the call to the original function inside the adapter must not be dropped.
let n = 0;
const f: () => null = () => {
  n++;
  return null;
};
const g: (s: string) => unknown = f;
console.log(g("a"), g("b"));
console.log(n);
function run(cb: (s: string) => unknown): void {
  cb("x");
  cb("y");
}
run(f);
console.log(n);
// typeof +d: the type is known at compile time, but +d must call valueOf(), so it cannot be dropped.
class Tick {
  count = 0;
  valueOf(): number {
    this.count++;
    return 7;
  }
}
const t = new Tick();
console.log(typeof +t, t.count);
// An expression-bodied arrow function returning null: calling it must not stop at the end of the function.
const nul = (): null => null;
const viaUnknown: (s: string) => unknown = nul;
console.log(nul(), viaUnknown("z"));
