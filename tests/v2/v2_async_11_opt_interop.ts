export {};
// generators / async functions (generic code) next to predicted code: unboxed module variables and direct calls of
// functions whose parameters are unboxed integers
const opening = 12000;
let counter = 0;
const log: string[] = [];
function tick(name: string, n: number): Promise<void> {
  let p: Promise<void> = Promise.resolve();
  for (let i = 1; i <= n; i++) {
    p = p.then(() => {
      log.push(name + i);
    });
  }
  return p;
}
function add(a: number, b: number): number {
  return a + b;
}
function* gen(n: number) {
  for (let i = 0; i < n; i++) yield add(i, opening);
}
async function main() {
  await null;
  counter = counter + 1;
  console.log("opening", opening, counter, add(2, 3));
  await tick("t", 3);
  console.log(log.join(" "), [...gen(2)].join(","));
}
main();
// a method of a closure-returned object called inside a generator (w-v2syn's reduction)
function mkCounter(n: number) {
  return {
    get() {
      return n;
    },
  };
}
function* g() {
  const c = mkCounter(2);
  yield c.get();
}
console.log([...g()]);
