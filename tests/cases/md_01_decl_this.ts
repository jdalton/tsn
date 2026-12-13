// `this` in a top-level function declaration, called through a typed function slot
// (the shape of micromark tokenizers: `function tokenize(this: TokenizeContext, effects, ok, nok)`).
interface Ctx { name: string; events: number[] }
type State = (code: number) => State | undefined;
type Tokenizer = (this: Ctx, ok: State, nok: State) => State;
interface Construct { name: string; tokenize: Tokenizer }

function tokenizeA(this: Ctx, ok: State, nok: State): State {
  const self = this;
  return start;
  function start(code: number): State | undefined {
    self.events.push(code);
    return code > 0 ? ok(code) : nok(code);
  }
}
function previous(this: Ctx, code: number): boolean {
  return code !== 36 || this.events.length > 0;
}
const a: Construct = { name: "a", tokenize: tokenizeA };
const ctx: Ctx = { name: "c", events: [] };
const okS: State = (c) => { console.log("ok", c); return undefined; };
const nokS: State = (c) => { console.log("nok", c); return undefined; };
const s = a.tokenize.call(ctx, okS, nokS);
s(5);
s(-1);
console.log(ctx.events.join(","), previous.call(ctx, 36), previous.call({ name: "x", events: [] }, 36));
