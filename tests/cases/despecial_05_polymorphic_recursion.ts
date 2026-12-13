// Polymorphic recursion: a generic function calling itself (directly or through another) with type arguments built from its
// own. Specialising per type argument never ends (Wrap<Wrap<…>>); the recursive call uses the erased instance (codegen/polyrec.rs).
type Wrap<T> = { v: T };
function nest<T>(x: T, n: number): string {
  if (n === 0) return JSON.stringify(x);
  return nest<Wrap<T>>({ v: x }, n - 1);
}
console.log(nest(1, 3), nest("s", 0), nest([true], 2));

// mutual recursion with growing type arguments (typebox's ExtendsLeft / ExtendsRight shape)
function left<A>(a: A, depth: number): string {
  return depth === 0 ? "L" + JSON.stringify(a) : right<A[]>([a], depth - 1);
}
function right<B>(b: B, depth: number): string {
  return depth === 0 ? "R" + JSON.stringify(b) : left<{ b: B }>({ b }, depth - 1);
}
console.log(left(7, 3), left("x", 4), left(1, 0));
