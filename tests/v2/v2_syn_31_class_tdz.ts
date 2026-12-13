// The temporal dead zone of a module's own top-level class / let / const binding, read by top-level code above the
// declaration: ReferenceError "Cannot access 'X' before initialization" (Node), then normal use after it.
function report(f: () => unknown) {
  try {
    console.log("ok", f());
  } catch (e) {
    console.log((e as Error).constructor.name, (e as Error).message, e instanceof ReferenceError);
  }
}
let made: unknown;
try {
  // @ts-ignore (used before its declaration: the point of the test)
  made = new Late();
} catch (e) {
  console.log((e as Error).name + ": " + (e as Error).message);
}
try {
  // @ts-ignore
  console.log(typeof Late);
} catch (e) {
  console.log("typeof:", (e as Error).message);
}
try {
  // @ts-ignore
  console.log(limit + 1);
} catch (e) {
  console.log("const:", (e as Error).message);
}
try {
  // @ts-ignore
  console.log(counter);
} catch (e) {
  console.log("let:", (e as Error).message);
}
class Late {
  v = 7;
  static make() {
    return new Late();
  }
}
const limit = 10;
let counter = 0;
counter++;
console.log(made === undefined, new Late().v, Late.make().v, limit, counter);
report(() => new Late().v);
