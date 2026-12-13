// A formerly rejected test case (cases-reject/json_r05_nested_literal_order.ts): an object type whose field order is nondeterministic and that is enumerated is now stored as a dictionary (order_dict in w-pi2), with output matching Node
// Objects nested inside are the same: the outer layer is written in order, the inner layer is not.
interface Inner { a: number; b: number }
interface Outer { name: string; inner: Inner; list: Inner[] }
const o: Outer = { name: "o", inner: { a: 1, b: 2 }, list: [{ b: 4, a: 3 }] };
console.log(JSON.stringify(o));
