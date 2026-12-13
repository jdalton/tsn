// Class instances as AsyncIterable<T>: every for await asks the instance for a new iterator (like Node); a real async generator passed
// in the same place has no other members (.label reads undefined); a subclass overriding [Symbol.asyncIterator]() is called through the method table.
class Numbers {
  label = "nums";
  readonly n: number;
  constructor(n: number) { this.n = n; }
  async *[Symbol.asyncIterator](): AsyncGenerator<number> {
    for (let i = 0; i < this.n; i++) yield i;
  }
}
class Doubled extends Numbers {
  override async *[Symbol.asyncIterator](): AsyncGenerator<number> {
    yield 100;
    yield 200;
  }
}
async function* plain(): AsyncGenerator<number> {
  yield 7;
}
function hasLabel(src: AsyncIterable<number>): src is AsyncIterable<number> & { label: string } {
  return typeof (src as { label?: unknown }).label === "string";
}
async function sum(src: AsyncIterable<number>): Promise<string> {
  let total = 0;
  for await (const x of src) total += x;
  let again = 0;
  for await (const x of src) again += x;
  return `${hasLabel(src) ? src.label : "-"}:${total}:${again}`;
}
async function main() {
  console.log(await sum(new Numbers(4)));
  console.log(await sum(new Doubled(9)));
  console.log(await sum(plain()));
  const lazy: () => Promise<AsyncIterable<number>> = async () => new Numbers(3);
  console.log(await sum(await lazy()));
}
main();
