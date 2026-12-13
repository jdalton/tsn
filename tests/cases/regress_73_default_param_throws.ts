// An exception thrown in a parameter's default value: it must be catchable by the caller's try (previously the default value was generated "outside the function", so the exception directly became Uncaught);
// Default values are also part of the function body: after calling such a function you must check the exception flag, and in terms of evaluation order it is not pure either (function summary src/summary.rs).
const log: string[] = [];
function t(s: string): number { log.push(s); return s.length; }
function bad(): number { throw new Error("boom"); }
function f(a: number, b: number = bad()): number { return a + b; }
function g(a: number, b: number = t("default")): number { return a + b; }
const h = (a: number, b: string = String(bad())): string => a + b;
class C {
  m(a: number, b: number = bad()): number { return a * b; }
  s(x: string = "s" + bad()): string { return x; }
}
function run(): string {
  try {
    console.log(f(1));
    console.log("not reached");
  } catch (e) {
    console.log("caught f", (e as Error).message);
  }
  try {
    console.log(h(1));
  } catch (e) {
    console.log("caught h");
  }
  const c = new C();
  try {
    console.log(c.m(2));
  } catch (e) {
    console.log("caught m");
  }
  try {
    return c.s();
  } catch (e) {
    return "caught s";
  }
}
console.log(run());
console.log(f(1, 2), h(1, "x"), new C().m(2, 3), new C().s("y"));
// A function whose default values have side effects is not pure: the order of two calls must be correct.
console.log(g(1) + g(2, t("explicit")), log.join(","));
console.log(g(t("a")) - g(t("bb")), log.join(","));
