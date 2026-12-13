export {};
// Round 4: a captured variable's cell whose first use on every path is its initializing store does not hold its
// initial undefined in the predictions (predict.rs cell_init_overwritten): element accesses through it are proven array
// accesses. Edges: a closure made before the store (sees the variable uninitialized), a catch handler that reads the
// variable after a throw before its initialization, a `let` assigned on one branch only, cells re-created per loop
// iteration, and a closure that outlives its iteration.
const fs: (() => number)[] = [];
for (let r = 0; r < 4; r++) {
  const sums: number[] = [];
  for (let d = 0; d < 3; d++) sums.push(d + r);
  fs.push(() => sums[0] + sums[1] + sums[2]);
  [1, 2, 3].forEach((k) => {
    sums[k % 3] = sums[k % 3] + k;
  });
}
console.log("loop", fs.map((f) => f()).join(","));

function early(): string {
  let get: () => string = () => "none";
  try {
    get = () => typeof late + ":" + String(late && late.length);
    console.log("before", (() => { try { return get(); } catch (e) { return (e as Error).constructor.name; } })());
    var late: number[] = [1, 2];
    return get();
  } catch (e) {
    return "caught " + (e as Error).constructor.name;
  }
}
console.log("early", early());

function branch(f: boolean): number {
  let xs: number[] | undefined;
  if (f) xs = [5, 6];
  const g = () => (xs ? xs[1] : -1);
  return g();
}
console.log("branch", branch(true), branch(false));

function thrown(n: number): string {
  let out = "";
  try {
    if (n > 0) throw new Error("x");
    const arr = [7];
    out = String((() => arr[0])());
  } catch (e) {
    out = "c";
  }
  return out;
}
console.log("thrown", thrown(0), thrown(1));
