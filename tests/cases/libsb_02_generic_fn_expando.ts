// es-toolkit partial.ts: a property attached to a generic overloaded function declaration (`partial.placeholder = placeholderSymbol`)
export function partial<F extends (...args: any[]) => any>(f: F, a: number): (...args: any[]) => ReturnType<F>;
export function partial<F extends (...args: any[]) => any>(f: F, a: symbol, b: number): (...args: any[]) => ReturnType<F>;
export function partial<F extends (...args: any[]) => any>(f: F, ...args: any[]): (...args: any[]) => ReturnType<F> {
  return (x: number) => args[0] === placeholderSymbol ? f(x, args[1]) : f(args[0], x);
}
const placeholderSymbol: unique symbol = Symbol('partial.placeholder');
partial.placeholder = placeholderSymbol;
const sub = (a: number, b: number) => a - b;
console.log(partial(sub, 10)(3), partial(sub, partial.placeholder, 10)(3));
console.log(String(partial.placeholder), typeof partial.placeholder, partial.placeholder === placeholderSymbol);
