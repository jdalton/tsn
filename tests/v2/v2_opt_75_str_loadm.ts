export {};
// `s.charCodeAt(i)` where the argument is read after the method (a captured counter): the method load of a proven
// string checks the string entry of its cache inline. Replacing the method (a function, then a getter that changes the
// counter before the argument is read) must still be seen, in JS order.
function scanner(text: string) {
  let pos = 0;
  function next(): number {
    return pos < text.length ? text.charCodeAt(pos++) : -1;
  }
  function sum(): number {
    let n = 0;
    while (pos < text.length) n += text.charCodeAt(pos++);
    return n;
  }
  return { next, sum, reset: () => (pos = 0), bump: () => pos++ };
}
const s = scanner("hello, world");
console.log(s.next(), s.next(), s.sum());
s.reset();
const orig = String.prototype.charCodeAt;
(String.prototype as any).charCodeAt = function (this: string, i: number) {
  return orig.call(this, i) + 1000;
};
console.log(s.next(), s.sum());
s.reset();
Object.defineProperty(String.prototype, "charCodeAt", {
  configurable: true,
  get() {
    s.bump(); // runs before the argument `pos++` is read
    return orig;
  },
});
console.log(s.next(), s.next(), s.next());
Object.defineProperty(String.prototype, "charCodeAt", { configurable: true, writable: true, value: orig });
s.reset();
console.log(s.sum());
