// Bug: a generic type argument inferred as never (Promise<never> passed to tap<T>), variables of type never, an arrow function body that is a never call, never in async, and a then callback that always throws.
function msg(e: unknown): string { return e instanceof Error ? e.message : "?"; }
function fail(m: string): never { throw new Error(m); }
// The arrow function's expression body is a never call.
const thrower = (m: string): never => fail("arrow " + m);
const orFail = (x: number | undefined): number => x ?? fail("no x");
try { console.log(orFail(1)); thrower("t"); } catch (e) { console.log("caught " + msg(e)); }
// A never call as a statement, in an if branch.
function parse(s: string): number {
  if (s === "") fail("empty");
  const n = Number(s);
  if (Number.isNaN(n)) { fail("nan " + s); }
  return n;
}
try { console.log(parse("12")); console.log(parse("zz")); } catch (e) { console.log("caught " + msg(e)); }
// Exhaustiveness checks: a variable of type never, passed to a parameter, put into a template string.
type Shape = { kind: "sq"; side: number } | { kind: "ci"; r: number };
function unreachable(x: never, where: string): never { throw new Error("unreachable " + where); }
function area(s: Shape): number {
  switch (s.kind) {
    case "sq": return s.side * s.side;
    case "ci": return 3 * s.r * s.r;
    default: {
      const rest: never = s;
      return unreachable(rest, "area");
    }
  }
}
function label(s: Shape): string {
  if (s.kind === "sq") return "square";
  if (s.kind === "ci") return "circle";
  const rest: never = s;
  return rest;
}
console.log(area({ kind: "sq", side: 3 }), area({ kind: "ci", r: 2 }), label({ kind: "ci", r: 1 }));
// never as a callback's parameter type, a function stored in a variable.
const handlers: ((x: never, tag: string) => string)[] = [(x: never, tag: string): string => "h1 " + tag];
function callNever(tag: string): string {
  try { return fail("inside " + tag); } catch (e) { return "recovered " + msg(e); }
}
console.log(handlers.length, callNever("c"));
// never in async.
async function mayFail(ok: boolean): Promise<number> {
  await Promise.resolve();
  return ok ? 1 : fail("async not ok");
}
function tap<T>(label: string, work: Promise<T>): Promise<T> {
  return work.then((value: T) => { console.log(label + " ok"); return value; });
}
function tap2<T>(label: string, work: Promise<T>): Promise<T> {
  return work.then((value: T) => { console.log(label + " ok2"); return value; }, (e: unknown) => { console.log(label + " failed2 " + msg(e)); throw e; });
}
function broken(): Promise<never> { return Promise.reject(new Error("broken")); }
async function main(): Promise<void> {
  try { console.log(await mayFail(true)); console.log(await mayFail(false)); } catch (e) { console.log("caught " + msg(e)); }
  try { await tap("b", broken()); } catch (e) { console.log("caught " + msg(e)); }
  console.log(await tap("n", Promise.resolve(3)));
  try { await tap2("b2", broken()); } catch (e) { console.log("caught " + msg(e)); }
  console.log(await tap2("n2", Promise.resolve("s")));
}
main().then(() => console.log("done"));
function id<T>(x: T): T { return x; }
function first<T>(xs: T[], fallback: T): T { return xs.length > 0 ? xs[0] : fallback; }
console.log(id(5), first([], "none"), first([1, 2], 0));
