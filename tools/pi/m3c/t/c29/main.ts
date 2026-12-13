// Async generator objects reached through dynamic values (pi's virtual-modules.ts holds module namespaces as unknown): a function
// returning one called through `unknown`, an async function returning one, and the object itself boxed. The dynamic value is a view
// of the same generator: next / return dispatch to it, and identity is kept.
async function* lines(n: number): AsyncGenerator<string> {
  for (let i = 0; i < n; i++) yield `l${i}`;
}
async function open(n: number): Promise<AsyncGenerator<string>> {
  return lines(n);
}
async function* echo(): AsyncGenerator<number, void, number> {
  let v = 0;
  while (v < 3) v = yield v * 10;
}
const ns: Record<string, unknown> = { lines, open, echo, label: "x" };
type NFn = (n: number) => unknown;
async function main(): Promise<void> {
  const g = (ns.lines as NFn)(2) as any;
  console.log(typeof g, typeof g.next, Object.keys(g).length, JSON.stringify(g));
  console.log(JSON.stringify(await g.next()));
  while (true) {
    const r = await g.next();
    if (r.done) break;
    console.log("loop", r.value);
  }
  console.log(JSON.stringify(await g.next()));
  const g2 = await ((ns.open as NFn)(3) as Promise<any>);
  console.log(JSON.stringify(await g2.next()));
  console.log(JSON.stringify(await g2.return()));
  console.log(JSON.stringify(await g2.next()));
  const typed = lines(2);
  const u: unknown = typed;
  const back = u as AsyncGenerator<string>;
  console.log(back === typed, u === (typed as unknown));
  for await (const l of back) console.log("back", l);
  const e = (ns.echo as () => unknown)() as any;
  console.log(JSON.stringify(await e.next()), JSON.stringify(await e.next(1)), JSON.stringify(await e.next(2)), JSON.stringify(await e.next(5)));
}
main();
