// When a parameter is a conditional type, the type argument of a generic call is taken from what the type checker solved (createHasher from @noble/hashes)
interface Hash<T> { blockLen: number; update(x: number): T; digest(): number; }
type Cons<T, Opts = undefined> = Opts extends undefined ? () => T : (opts?: Opts) => T;
class Sum implements Hash<Sum> {
  blockLen = 4;
  acc = 0;
  update(x: number): Sum { this.acc += x; return this; }
  digest(): number { return this.acc * 2; }
}
function make<T extends Hash<T>, Opts = undefined>(c: Cons<T, Opts>): (xs: number[]) => number {
  const tmp = (c as () => T)();
  console.log('blockLen', tmp.blockLen);
  return (xs: number[]) => {
    const h = (c as () => T)();
    for (const x of xs) h.update(x);
    return h.digest();
  };
}
const f = make(() => new Sum());
console.log(f([1, 2, 3]), f([]));
