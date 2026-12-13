export {};
// recursion: direct calls with unboxed number parameters and results
function fib(n: number): number {
  return n < 2 ? n : fib(n - 1) + fib(n - 2);
}
console.log("fib", fib(35));
