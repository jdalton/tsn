// expect-error: without return()
// A hand-written async iterator object without return(): for await's early exit would await a return() Node never calls (one tick
// of difference), so it is refused explicitly (src/codegen/agenlit.rs).
const it: AsyncIterableIterator<number> = {
  async next(): Promise<IteratorResult<number>> {
    return { value: 1, done: false };
  },
  [Symbol.asyncIterator]() {
    return this;
  },
};
async function main(): Promise<void> {
  for await (const v of it) {
    console.log(v);
    break;
  }
}
main();
