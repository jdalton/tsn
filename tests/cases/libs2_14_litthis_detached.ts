// Taking a method out as a value and calling it without an object: this is undefined, and using it throws TypeError (like Node)
export {}; // Run as an ES module (strict mode: inside the extracted method, this is undefined)
interface Counter {
  n: number;
  inc(): number;
  label(): string;
}
function counter(start: number): Counter {
  return {
    n: start,
    inc() {
      this.n += 1;
      return this.n;
    },
    label() {
      return "fixed";
    },
  };
}
const c = counter(5);
console.log(c.inc(), c.inc(), c.n);
const lab = c.label;
console.log(lab()); // Doesn't use this: as usual
const inc = c.inc;
try {
  console.log(inc());
} catch (e) {
  console.log(e instanceof TypeError, (e as Error).message);
}
// Taken out and then called via another object: this is that object
const d: Counter = { n: 100, inc: c.inc, label: c.label };
console.log(d.inc(), c.n);
