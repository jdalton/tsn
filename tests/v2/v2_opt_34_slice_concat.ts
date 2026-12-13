export {};
// Round 5 (w173): Array.prototype.slice / concat on plain arrays are modeled (predict.rs array_native): the receiver no
// longer escapes, the copies get the elements' facts.
interface P { id: number; v: number }
const ps: P[] = [];
for (let i = 0; i < 50; i++) ps.push({ id: i, v: i * 3 });
const head = ps.slice(0, 10);
const both = head.concat(head, [{ id: 99, v: 1 }]);
let s = 0;
for (let i = 0; i < both.length; i++) s += both[i].v;
console.log(head.length, both.length, s, ps.slice(-2).map((p: P) => p.id).join(","));
console.log([1, 2].concat(3 as never, [4, [5]] as never).length, [1, 2, 3].slice(1.5 as number).join());
// bounds with valueOf / a spreadable-flagged object / a species constructor: the generic path, same output as Node
const b = { valueOf() { console.log("valueOf"); return 1; } };
console.log([7, 8, 9].slice(b as unknown as number).join());
// (Symbol.isConcatSpreadable = false on an array: the runtime spreads it anyway, docs/bugs.md)
class MyArr extends Array<number> {}
const m = MyArr.from([1, 2, 3]);
console.log(m.slice(1) instanceof MyArr);
