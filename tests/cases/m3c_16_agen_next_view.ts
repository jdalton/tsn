// An async generator declared with next() type undefined (AsyncIterator<T, any, undefined>) handed to a parameter typed
// () => AsyncIterator<T> (next() type any): the same generator object, iterated by for await and by explicit next(value).
class Box<T> {
  private iterator: () => AsyncIterator<T>;
  constructor(iterator: () => AsyncIterator<T>) {
    this.iterator = iterator;
  }
  async all(): Promise<T[]> {
    const out: T[] = [];
    const it = this.iterator();
    for (;;) {
      const r = await it.next();
      if (r.done) break;
      out.push(r.value);
    }
    return out;
  }
  async first(): Promise<T | undefined> {
    const it = this.iterator();
    const r = await it.next("ignored");
    return r.done ? undefined : r.value;
  }
}

function make(items: string[]): Box<string> {
  async function* iterator(): AsyncIterator<string, any, undefined> {
    for (const s of items) {
      yield s;
      console.log("after", s);
    }
  }
  return new Box(iterator);
}

async function* nums(): AsyncGenerator<number, void, undefined> {
  yield 1;
  yield 2;
}

async function main() {
  const b = make(["a", "b", "c"]);
  console.log((await b.all()).join(","));
  console.log(await b.first());
  const g: () => AsyncIterator<number> = nums;
  const it = g();
  const r1 = await it.next();
  const r2 = await it.next(5);
  const r3 = await it.next();
  console.log(r1.value, r1.done, r2.value, r2.done, r3.value, r3.done);
}
main();
