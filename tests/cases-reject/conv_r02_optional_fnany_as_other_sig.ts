// expect-error: error[TSN2017]: calling function values with several different signatures (f(n)s | f(s,s)s) as f(s,s,n)s is not supported yet
// A nullable "one of several signatures" function (h?: A | B) asserted to a third signature and called: when stored, it was converted by choosing a signature according to its own parameter count,
// calling by another signature, the argument's bit pattern doesn't match (previously it silently compiled: Node prints np, the compiled one prints n1).
type A = (x: number) => string;
type B = (x: string, y: string) => string;
interface Opts { h?: A | B }
function run(o: Opts): string {
  const f: ((x: string, y: string, z: number) => string) | undefined = o.h as ((x: string, y: string, z: number) => string) | undefined;
  if (f) return f("p", "q", 1);
  return "none";
}
console.log(run({ h: (x: number) => "n" + x }));
console.log(run({ h: (x: string, y: string) => x + y }));
console.log(run({}));
