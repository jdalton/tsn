// expect-error: error[TSN2099]: reading .length is not supported yet
// convtab cell Fn -> FnAny: a function value whose type is a union of signatures is adapted per signature; reading `.length`
// of the signature-erased closure is not implemented. Node prints "3 1 2".
type F = ((x: number) => number) | ((x: string, y: string) => string);
function pick(n: number): F { return n ? (x: number) => x + 1 : (x: string, y: string) => x + y; }
const f = pick(1);
console.log((f as (x: number) => number)(1), f.length, pick(0).length);
