const xs: unknown[] = [1, "s", true, null, undefined, [1], { a: 1 }];
console.log(xs.map((x) => Object.prototype.toString.call(x)).join(" "));
function f(src: string): string {
  if (typeof src !== "string") return "bad " + Object.prototype.toString.call(src);
  return "ok " + Object.prototype.toString.call(src);
}
console.log(f("a"), Object.prototype.toString.call([1, 2]), Object.prototype.toString.call(3));
