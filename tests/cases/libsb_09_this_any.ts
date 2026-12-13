// es-toolkit debounce: `const debounced = function (this: any, ...args) { pendingThis = this; … }`, later `func.apply(pendingThis, args)`
function wrap<F extends (...args: any[]) => void>(func: F) {
  let pendingThis: any = undefined;
  let pendingArgs: Parameters<F> | null = null;
  const debounced = function (this: any, ...args: Parameters<F>) {
    pendingThis = this;
    pendingArgs = args;
  };
  const flush = () => {
    if (pendingArgs !== null) func.apply(pendingThis, pendingArgs);
  };
  return { debounced, flush };
}
const out: number[] = [];
const w = wrap((x: number) => { out.push(x); });
w.debounced(1); w.debounced(2);
w.flush();
console.log(JSON.stringify(out));
class K { n = 7; show(this: K) { return this.n; } }
const seen: any[] = [];
const w2 = wrap(function (this: any) { seen.push(this === undefined ? "undef" : this.n); });
w2.debounced.call(new K());
w2.flush();
console.log(JSON.stringify(seen));
