// expect-error: error[TSN2001]: class Tagged extends the built-in Promise but does not implement then, catch, finally itself; not supported yet (only Promise subclasses that override all three are supported)
// A Promise subclass that keeps Promise's own then / catch / finally would need the native promise state behind a program class
// (codegen/promsub.rs only covers subclasses overriding all three, like the SDKs' APIPromise): reported, not approximated.
class Tagged<T> extends Promise<T> {
  tag = "t";
}
const t = new Tagged<number>((resolve) => resolve(1));
t.then((v) => console.log(t.tag, v));
