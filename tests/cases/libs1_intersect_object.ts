// X & object (msgpack's DecoderOptions<undefined> = Readonly<Partial<{...}>> & ContextOf<undefined>): just treat it as X
type ContextOf<C> = C extends undefined ? object : { context: C };
type Options<C = undefined> = Readonly<Partial<{ maxDepth: number; useBigInt: boolean }>> & ContextOf<C>;

function describe(opts: Options = {}): string {
  return `depth=${opts.maxDepth ?? 100} big=${opts.useBigInt ?? false}`;
}
const o: Options = { maxDepth: 3 };
const list: Options[] = [o, {}, { useBigInt: true }];
console.log(describe(), describe(o), list.map(describe).join(" | "));
function withCtx(opts: Options<string>): string {
  return opts.context + ":" + (opts.maxDepth ?? 0);
}
console.log(withCtx({ context: "c", maxDepth: 2 }));
