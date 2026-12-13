export {};
// for await: async generators, sync iterables of promises, user async iterators, early exit closes, ordering
async function* pages(n: number) {
  try {
    for (let i = 0; i < n; i++) {
      await new Promise((r) => setTimeout(r, 1));
      yield "page" + i;
    }
  } finally {
    console.log("pages finally", n);
  }
}
class Stream {
  #q: string[] = [];
  #done = false;
  push(s: string) {
    this.#q.push(s);
  }
  end() {
    this.#done = true;
  }
  async *[Symbol.asyncIterator]() {
    while (this.#q.length > 0 || !this.#done) {
      const v = this.#q.shift();
      if (v !== undefined) yield v;
      else await new Promise((r) => setTimeout(r, 1));
    }
  }
}
async function main() {
  for await (const p of pages(2)) console.log(p);
  for await (const p of pages(5)) {
    if (p === "page1") break;
    console.log("early", p);
  }
  for await (const v of [1, Promise.resolve(2), 3]) console.log("sync", v);
  const s = new Stream();
  s.push("a");
  setTimeout(() => {
    s.push("b");
    s.end();
  }, 2);
  const got: string[] = [];
  for await (const e of s) got.push(e);
  console.log(got.join(","));
  // a hand-written async iterator with return()
  let i = 0;
  const it = {
    [Symbol.asyncIterator]() {
      return {
        next: async () => ({ value: i++, done: i > 4 }),
        return: async () => {
          console.log("return called at", i);
          return { value: undefined, done: true };
        },
      };
    },
  };
  for await (const v of it) {
    if (v === 2) break;
    console.log("it", v);
  }
  try {
    for await (const v of pages(3)) {
      throw new Error("stop at " + v);
    }
  } catch (e) {
    console.log((e as Error).message);
  }
  // destructuring in the head, an outer labeled continue
  outer: for (const k of ["x", "y"]) {
    for await (const [a, b] of [[k, 1], [k, 2]] as [string, number][]) {
      if (b === 2) continue outer;
      console.log("pair", a, b);
    }
  }
  // a non-object result
  const bad = { [Symbol.asyncIterator]: () => ({ next: async () => 7 as any }) };
  try {
    for await (const _ of bad) console.log("never");
  } catch (e) {
    console.log(String(e));
  }
  // yield* over a sync iterable inside an async generator
  async function* mix() {
    yield* [Promise.resolve("m1"), "m2"];
    yield* pages(1);
  }
  for await (const m of mix()) console.log(m);
}
// ordering against plain promise chains
async function tick(tag: string) {
  for await (const v of [1, 2]) console.log(tag, v);
}
Promise.resolve().then(() => console.log("p1")).then(() => console.log("p2")).then(() => console.log("p3"));
tick("t").then(() => main());
