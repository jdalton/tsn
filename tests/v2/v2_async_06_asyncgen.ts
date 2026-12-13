export {};
// async generators: await inside, queued next() calls, return / throw, yield* of another async generator
async function* ticks(n: number): AsyncGenerator<string, string, any> {
  try {
    for (let i = 0; i < n; i++) {
      await new Promise((r) => setTimeout(r, 1));
      const got: any = yield "tick " + i;
      if (got) console.log("got", got);
    }
    return "ticks done";
  } finally {
    console.log("ticks finally");
  }
}
async function* both(): AsyncGenerator<string, void, any> {
  yield "start";
  const r = yield* ticks(2);
  yield "inner returned " + r;
}
async function main() {
  const g = ticks(3);
  // requests queue up: each promise settles in order
  const ps = [g.next(), g.next("a"), g.next("b"), g.next("c"), g.next()];
  const rs = await Promise.all(ps);
  for (let i = 0; i < rs.length; i++) console.log(rs[i].value, rs[i].done);
  const h = ticks(5);
  console.log(await h.next());
  console.log(await h.return("stopped"));
  console.log(await h.next());
  const k = ticks(5);
  console.log(await k.next());
  try {
    await k.throw(new Error("thrown in"));
  } catch (e: any) {
    console.log("rejected:", e.message);
  }
  const b = both();
  let s = await b.next();
  while (!s.done) {
    console.log("both:", s.value);
    s = await b.next();
  }
}
main();
