export {};
// callbacks through filter/map/reduce/forEach and a closure counter (the bench/mapfilter workload)
type Emp = { id: number; dept: number; salary: number };
const N = 100000;
const emps: Emp[] = [];
for (let i = 0; i < N; i++) {
  emps.push({ id: i, dept: i % 12, salary: 30000 + ((i * 7919) % 70000) });
}
let r1 = 0;
let r2 = 0;
let r3 = 0;
for (let round = 0; round < 24; round++) {
  r1 += emps
    .filter((e: Emp) => e.salary >= 70000)
    .map((e: Emp) => e.salary * 2)
    .reduce((a: number, v: number) => a + v, 0);
  r2 += emps.filter((e: Emp) => e.dept === 3).length;
  const sums: number[] = [];
  for (let d = 0; d < 12; d++) sums.push(0);
  emps.forEach((e: Emp) => {
    sums[e.dept] = sums[e.dept] + e.salary;
  });
  r3 += sums[round % 12];
}
let counter = 0;
const inc = (k: number) => {
  counter += k;
  return counter;
};
for (let i = 0; i < 5000000; i++) inc(i % 3);
console.log("closures", r1 % 1000000007, r2, r3, counter);
