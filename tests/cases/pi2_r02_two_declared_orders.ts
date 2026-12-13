// A formerly rejected test case (cases-reject/json_r02_two_declared_orders.ts): an object type whose field order is nondeterministic and that is enumerated is now stored as a dictionary (order_dict in w-pi2), with output matching Node
// Two types with the same shape but different declared order share one struct: which order to output is nondeterministic.
interface A { x: number; y: number }
interface B { y: number; x: number }
const a: A = { x: 1, y: 2 };
const b: B = { y: 3, x: 4 };
console.log(JSON.stringify(a), JSON.stringify(b));
