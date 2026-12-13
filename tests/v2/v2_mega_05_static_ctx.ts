// A parse context passed to a static helper of an error class whose instances are thrown (REPORT-v2mega round 2): the
// class escapes with the thrown errors, its static methods stay the class body's (pinned), the helper only reads the
// context (a read-only parameter): the context's fields stay known. Also: statics that the program does reassign,
// delete or define, subclasses inheriting statics, descriptors of pinned statics.
class ParseError extends Error {
  pos: number;
  constructor(msg: string, opts: { src: string; pos: number }) { super(msg + " at " + opts.pos + " of " + opts.src.length); this.pos = opts.pos; }
  static x(msg: string, ctx: { s: string; p: number }, at?: number): never { throw new ParseError(msg, { src: ctx.s, pos: at ?? ctx.p }); }
  static where(ctx: { s: string; p: number }) { return ctx.s.slice(Math.max(0, ctx.p - 2), ctx.p + 2); }
}
type Ctx = { s: string; p: number; d: number };
function skip(ctx: Ctx) { while (ctx.p < ctx.s.length && (ctx.s.charCodeAt(ctx.p) === 32 || ctx.s.charCodeAt(ctx.p) === 9)) ctx.p++; }
function word(ctx: Ctx): string {
  const st = ctx.p;
  while (ctx.p < ctx.s.length) { const c = ctx.s.charCodeAt(ctx.p); if (c < 97 || c > 122) break; ctx.p++; }
  if (st === ctx.p) ParseError.x("expected a word near '" + ParseError.where(ctx) + "'", ctx);
  return ctx.s.slice(st, ctx.p);
}
function parse(src: string): string[] {
  const ctx: Ctx = { s: src, p: 0, d: 0 };
  const out: string[] = [];
  skip(ctx);
  while (ctx.p < ctx.s.length) { out.push(word(ctx)); skip(ctx); if (ctx.d++ > 100) ParseError.x("too deep", ctx, -1); }
  return out;
}
let n = 0, errs = 0, last = "";
for (let i = 0; i < 400; i++) {
  try { n += parse(i % 9 === 0 ? "ab cd 1x" : "  hello\tworld  foo ").length; } catch (e) { errs++; last = (e as Error).message + "/" + (e as ParseError).pos + "/" + (e instanceof ParseError); }
}
console.log(n, errs, last);
const d = Object.getOwnPropertyDescriptor(ParseError, "x")!;
console.log(typeof d.value, d.writable, d.enumerable, d.configurable, Object.getOwnPropertyNames(ParseError).sort().join(","));
class Sub extends ParseError { static y() { return "y"; } }
try { Sub.x("sub", { s: "abc", p: 1 }); } catch (e) { console.log((e as Error).message, Sub.y(), Sub.where({ s: "abcdef", p: 3 })); }
// a helper that keeps what it is given is no read-only parameter: the object escapes as before
class Keep { static last: unknown; static keep(o: { a: number }) { Keep.last = o; return o.a; } }
const ko = { a: 1 };
Keep.keep(ko); ko.a = 2;
try { throw new Keep(); } catch (e) { console.log((Keep.last as { a: number }).a, e instanceof Keep); }
