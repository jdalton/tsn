import dep from "./cjs_dep.cjs";

function addStep(a: number, b: number): number {
  return a + b * 2;
}

let total = 0;
for (let i = 0; i < 10; i++) {
  total = addStep(total, i);
}
console.log(dep.TAG, dep.compute(7), total);
