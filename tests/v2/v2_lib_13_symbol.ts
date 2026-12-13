export {};
// Symbol: identity, descriptions, registry, symbol-keyed properties (hidden from string-key enumerations), inspect

const A: symbol = Symbol("a"), A2: symbol = Symbol("a"), N: symbol = Symbol(), E: symbol = Symbol("");
console.log(typeof A, A === A2, A === A, String(A), String(N), String(E), A.toString(), A.description, N.description, E.description);
console.log(A, [A, N], { s: A }, `${String(A)}!`, Symbol.iterator, Symbol.iterator.description);
const R1: symbol = Symbol.for("app.key"), R2: symbol = Symbol.for("app.key");
console.log(R1 === R2, Symbol.keyFor(R1), Symbol.keyFor(A), Symbol.for("1").description);

const o: any = { plain: 1, [A]: "sa" };
o[N] = "sn";
o.after = 2;
console.log(o[A], o[N], o[A2], A in o, A2 in o, Object.keys(o), JSON.stringify(o));
console.log(o, Object.getOwnPropertySymbols(o).length, String(Object.getOwnPropertySymbols(o)[0]));
const copy: any = { ...o };
const assigned: any = Object.assign({}, o);
console.log(copy[A], assigned[N], Object.getOwnPropertySymbols(copy).length);
for (const k in o) console.log("for-in", k);
const D: symbol = Symbol("1");
const arr: any = [10, 20];
arr[D] = "x";
console.log(arr[D], arr.length, arr);

const m = new Map<unknown, string>([[A, "t"]]);
console.log(m.get(A), m.get(A2) ?? "other", new Set([A, A, A2]).size, m);
console.log(JSON.stringify({ k: A, l: [A] }), JSON.stringify(A), A == (A as any), (A as any) == "Symbol(a)", Boolean(A), !N);
console.log(Object.prototype.toString.call(A));
