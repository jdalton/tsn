// es-toolkit partial.ts: a property attached to an overloaded function declaration (`partial.placeholder = placeholderSymbol`),
// the value a `unique symbol` const declared after the function
export function partial(f: (a: number, b: number) => number, a: number): (b: number) => number;
export function partial(f: (a: number, b: number) => number, a: symbol, b: number): (a: number) => number;
export function partial(f: (a: number, b: number) => number, ...args: any[]): (x: number) => number {
  return (x: number) => args[0] === placeholderSymbol ? f(x, args[1]) : f(args[0], x);
}
const placeholderSymbol: unique symbol = Symbol('partial.placeholder');
partial.placeholder = placeholderSymbol;
type Placeholder = typeof placeholderSymbol;
const sub = (a: number, b: number) => a - b;
console.log(partial(sub, 10)(3), partial(sub, partial.placeholder, 10)(3));
const p = partial.placeholder;
console.log(String(p), typeof partial.placeholder, partial.placeholder === placeholderSymbol);
