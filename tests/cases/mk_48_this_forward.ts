// this in an ordinary function is only forwarded as-is (g.call(this, x)): even if the this in the type differs from what is actually given at the call, it is forwarded as-is (marked's walkTokens wrapper)
interface Opts { walk?: ((n: number) => number) | null; k: string }
class Inst { name = "inst"; run(cb: (n: number) => number): number { return cb.call(this, 2); } }
const user = function (this: unknown, n: number): number { return n * 10; };
const opts: Opts = { k: "o" };
opts.walk = function (n) {
  return user.call(this, n) + 1;
};
console.log(new Inst().run(opts.walk!));
