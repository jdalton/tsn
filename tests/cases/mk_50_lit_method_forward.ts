// A method in an object literal (walkTokens(token) { ... }) placed into a nullable function field, then forwarded as-is and called with this (marked's m3.use({ walkTokens }))
interface Tok { type: string; raw: string }
interface Ext { walkTokens?: ((t: Tok) => void | Promise<void>) | null; name?: string }
interface Opts { walkTokens?: null | ((t: Tok) => void | Promise<void> | (void | Promise<void>)[]) }
const seen: string[] = [];
const opts: Opts = {};
function use(...args: Ext[]) {
  for (const pack of args) {
    if (pack.walkTokens) {
      const w = pack.walkTokens;
      opts.walkTokens = function (t) { const vs: (void | Promise<void>)[] = []; vs.push(w.call(this, t)); return vs; };
    }
  }
}
use({
  walkTokens(token) {
    seen.push(token.type + ":" + token.raw.length);
  },
});
class M { run(cb: (t: Tok) => unknown) { cb.call(this, { type: "a", raw: "xx" }); } }
if (opts.walkTokens) new M().run(opts.walkTokens);
console.log(seen.join(","));
