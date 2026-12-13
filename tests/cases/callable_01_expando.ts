// Callable object: properties attached to a function (expando), a type with both a call signature and properties
type Hasher = { (msg: string): number; outputLen: number; create(): Counter };
class Counter { n = 0; add(s: string): Counter { this.n += s.length; return this; } }
function makeHasher(len: number): Hasher {
  const h = (msg: string): number => msg.length * len;
  h.outputLen = len;
  h.create = () => new Counter();
  return h;
}
const sha = makeHasher(32);
console.log(sha("abc"), sha.outputLen, sha.create().add("hello").n);
function useFn(f: (m: string) => number): number { return f("xy"); }
console.log(useFn(sha));
const hmac = (k: string, m: string): string => k + ":" + m;
hmac.create = (k: string) => k.toUpperCase();
console.log(hmac("a", "b"), hmac.create("key"));
const objs: Hasher[] = [makeHasher(1), makeHasher(2)];
for (const o of objs) console.log(o("zz"), o.outputLen);
