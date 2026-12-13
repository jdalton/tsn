export {};
// module variables: loads that may run before the store keep `undefined`
function early(): any {
  return later;
}
var later: any = 5;
console.log(early());
let n = 1;
function bump() {
  n = n + 1;
  return n;
}
console.log(bump(), bump());
const N = 1000;
const data: number[] = [];
for (let i = 0; i < N; i++) data.push(i % 13);
function total(): number {
  let t = 0;
  for (let i = 0; i < data.length; i++) t += data[i];
  return t;
}
console.log(total(), N);
let mixed: any = 1;
mixed = "s";
console.log(mixed + 1);
