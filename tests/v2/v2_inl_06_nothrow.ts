export {};
// pending-exception checks after operations that cannot throw once specialized (src/lir_pure.rs), and the throws
// summary over numeric functions: exceptions from operations on generic values must still propagate
function fib(n: number): number {
  return n < 2 ? n : fib(n - 1) + fib(n - 2);
}
console.log(fib(20));

function sq(x: number): number {
  let y = x;
  y++;
  y--;
  return -y * y + (y % 7) - (y | 0) / 3;
}
let acc = 0;
for (let i = 0; i < 100; i++) acc += sq(i);
console.log(acc);

// the same arithmetic on values that are not numbers: valueOf throws through the operators
function add(a: any, b: any): any {
  return a + b;
}
function lt(a: any, b: any): boolean {
  return a < b;
}
function neg(a: any): any {
  return -a;
}
const bad = { valueOf(): number { throw new Error("valueOf"); } };
for (const f of [() => add(1, bad), () => lt(bad, 2), () => neg(bad), () => lt(1, 2) && neg(1n)]) {
  try {
    console.log("ok", f());
  } catch (e) {
    console.log("caught", (e as Error).constructor.name, (e as Error).message);
  }
}
console.log(add(1, 2), add("a", 2), lt(1, 2), neg(3));

// a numeric function called both with numbers and with an object (one MIR function, both kinds of callers)
function twice(x: number): number {
  return x * 2;
}
console.log(twice(21));
try {
  console.log(twice(bad as unknown as number));
} catch (e) {
  console.log("caught", (e as Error).message);
}

// recursion that throws at the bottom: every level must see it
function down(n: number): number {
  if (n === 0) throw new RangeError("bottom");
  return down(n - 1) + 1;
}
try {
  console.log(down(10));
} catch (e) {
  console.log("caught", (e as Error).message);
}
