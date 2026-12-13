export {};
// computed class field keys keep symbols
const K = Symbol("kind");
const S = "str";
class T { [K] = "task"; [S] = 5; static [K] = "st"; }
const t: any = new T();
console.log(t[K], t.str, Object.getOwnPropertySymbols(t).length, Object.keys(t), (T as any)[K]);
