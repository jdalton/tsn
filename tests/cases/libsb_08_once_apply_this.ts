// es-toolkit once: `function (this: unknown, ...args: Parameters<F>) { cache = func.apply(this, args) } as F`
export function once<F extends (...args: any[]) => any>(func: F): F;
export function once<F extends (() => any) | ((...args: any[]) => void)>(func: F): F {
  let called = false;
  let cache: ReturnType<F>;
  return function (this: unknown, ...args: Parameters<F>): ReturnType<F> {
    if (!called) {
      called = true;
      cache = func.apply(this, args);
    }
    return cache;
  } as F;
}
const onceFn = once((x: number) => x + 1);
console.log(JSON.stringify([onceFn(1), onceFn(2)]));
const two = once((a: string, b: number) => a.repeat(b));
console.log(two("ab", 3), two("x", 1));
let n = 0;
const side = once(() => { n++; return n * 10; });
console.log(side(), side(), n);
