// A number-typed value holding undefined (a type assertion lie) computes as NaN in arithmetic but still prints as undefined itself.
const o: { a?: number } = {};
const n = (o.a as number) + 1;
console.log(n, o.a as number, String(o.a as number), (o.a as number) === undefined);
