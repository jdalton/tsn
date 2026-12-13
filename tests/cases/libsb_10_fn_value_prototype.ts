// es-toolkit partial: `if (func.prototype) { partialed.prototype = Object.create(func.prototype) }` with func a generic function value
export function partialImpl<F extends (...args: any[]) => any>(func: F, ...partialArgs: any[]): (...args: any[]) => ReturnType<F> {
  const partialed = function (this: unknown, ...providedArgs: any[]) {
    return func.apply(this, partialArgs.concat(providedArgs));
  };
  if (func.prototype) {
    partialed.prototype = Object.create(func.prototype);
  }
  return partialed;
}
const add = (a: number, b: number) => a + b;
console.log(partialImpl(add, 2)(3), (add as any).prototype === undefined);
