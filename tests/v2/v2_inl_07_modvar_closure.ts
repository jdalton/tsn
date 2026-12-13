export {};
// module variables stored by closures as well as by the module's top level (predict.rs initialized_mod_vars): kept
// unboxed when every value is a number, boxed otherwise; loads before the initializer still see undefined
let counter = 0;
const inc = (k: number) => {
  counter += k;
  return counter;
};
for (let i = 0; i < 1000; i++) inc(i % 3);
console.log("counter", counter);

let mixed: any = 1;
const setStr = () => {
  mixed = "s" + mixed;
};
mixed = mixed + 1;
setStr();
console.log("mixed", mixed, typeof mixed);

function early(): any {
  return late;
}
console.log("early", early());
var late: any = 5;
const bump = () => {
  late = late * 2;
};
bump();
console.log("late", late, early());

let flag = false;
const flip = () => {
  flag = !flag;
};
flip();
flip();
flip();
console.log("flag", flag);

// stored after calls ran (not "early"), read by a closure made after the store
console.log([1, 2, 3].map((x) => x * 2).join(","));
let total = 0;
const add = (k: number) => {
  total += k;
};
for (let i = 0; i < 10; i++) add(i);
console.log("total", total);

// a closure made before the store reads undefined
const peek = () => before;
console.log("peek", peek());
var before: any = 3;
console.log("peek", peek());
const twice = (f: () => void) => {
  f();
  f();
};
let n2 = 1;
twice(() => {
  n2 = n2 * 3;
});
console.log("n2", n2);
