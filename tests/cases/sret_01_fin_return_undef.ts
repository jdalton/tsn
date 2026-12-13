// A valueless `return;` inside try/finally in a function whose return type includes undefined must return undefined
// (the old path wrote a bare `return;` in a value-returning C function).
function f(x: number): number | undefined {
  try {
    if (x > 0) return;
    return x * 2;
  } finally {
    console.log("fin", x);
  }
}
function g(s: string): string | undefined {
  for (const c of [s, s + s]) {
    try {
      if (c.length > 3) return;
    } finally {
      console.log("g fin", c);
    }
  }
  return s;
}
console.log(f(1));
console.log(f(-2));
console.log(g("ab"));
console.log(g("a"));
