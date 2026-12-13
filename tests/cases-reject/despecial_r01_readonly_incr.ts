// expect-error: compound assignment / ++ / -- on the read-only property n of class Counter
// ++ on a field Object.defineProperty made non-writable for the whole class: refused at compile time (Node throws TypeError).
class Counter {
  n!: number;
  constructor() {
    Object.defineProperty(this, "n", { value: 0, writable: false, enumerable: true, configurable: true });
  }
}
const c = new Counter();
c.n++;
console.log(c.n);
export {};
