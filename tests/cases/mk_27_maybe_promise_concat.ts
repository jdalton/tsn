type MaybePromise = void | Promise<void>;
type Tok = { type: string; kids?: Tok[] };
function walk(toks: Tok[], cb: (t: Tok) => MaybePromise | MaybePromise[]): MaybePromise[] {
  let values: MaybePromise[] = [];
  for (const t of toks) {
    values = values.concat(cb.call(null, t));
    if (t.kids) values = values.concat(walk(t.kids, cb));
  }
  return values;
}
const seen: string[] = [];
const vs = walk([{ type: "a", kids: [{ type: "b" }] }, { type: "c" }], (t) => { seen.push(t.type); });
console.log(seen.join(","), vs.length, vs.every((v) => v === undefined));
