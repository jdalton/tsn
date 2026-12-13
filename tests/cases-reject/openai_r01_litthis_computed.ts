// expect-error: objects with methods are not supported yet
// A const object literal whose this-using method has a computed name ([Symbol.iterator]() { return this; }), the shape of the
// openai SDK's ReadableStreamToAsyncIterable / stream-utils iterators. The compiler panicked reading the computed name as text
// (codegen/litthis.rs); now it is refused explicitly (object literals with methods used as iterators are not supported yet).
const it = {
  i: 0,
  next(): IteratorResult<number> {
    if (this.i < 3) {
      const v = this.i;
      this.i++;
      return { value: v * 10, done: false };
    }
    return { value: undefined, done: true };
  },
  [Symbol.iterator]() {
    return this;
  },
};
for (const x of it) {
  console.log(x);
}
console.log(it.i);
