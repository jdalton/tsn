// `...rest: readonly unknown[]` stays the packed array of dynamic values (codegen/roview.rs): read directly, in a closure, and iterated.
function direct(...p: readonly unknown[]): string {
  return String(p[0]) + p.length;
}
function captured(...p: readonly unknown[]): string {
  return [1, 2].map((i) => String(p[i - 1]) + p.length).join(",");
}
function capturedLoop(...p: readonly unknown[]): string {
  const f = () => { let s = ""; for (const x of p) s += String(x); return s; };
  return f();
}
console.log(direct("a", 2), captured("x", 3), capturedLoop(1, "b", true));
