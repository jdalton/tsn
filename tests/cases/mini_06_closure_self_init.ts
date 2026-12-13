// A closure written in a variable's own initializer capturing that same variable (const h = { f: () => h.n }): when the closure is built the variable is not yet assigned,
// it must capture by reference - previously it copied by value the not-yet-initialized 0 (silently miscompiled)
function main(): void {
  const h: { n: number; f: () => number } = { n: 5, f: () => h.n };
  console.log(h.f());
  const fib: (n: number) => number = (n) => (n < 2 ? n : fib(n - 1) + fib(n - 2));
  console.log(fib(10));
}
main();
