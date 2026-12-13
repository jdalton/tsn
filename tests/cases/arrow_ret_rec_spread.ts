// An arrow whose declared return type is a string dictionary returns `{ ...h, y }` with h a dictionary: the result has h's keys too
// (pi's `transformHeaders: (headers) => ({ ...headers, "x-extra": v })` request transforms).
type Tf = (h: Record<string, string>) => Record<string, string>;
const add: Tf = (h) => ({ ...h, y: "2" });
console.log(JSON.stringify(add({ x: "1", z: "3" })));
function apply(t: Tf | undefined, h: Record<string, string>): string { return JSON.stringify(t ? t(h) : h); }
console.log(apply((h) => ({ ...h, auth: "k" }), { a: "b" }));
console.log(apply(undefined, { a: "b" }));
const opts: { tf?: Tf } = { tf: (h) => ({ y: "0", ...h }) };
console.log(Object.keys(opts.tf!({ y: "1", q: "w" })).join(","));
