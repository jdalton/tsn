// A formerly rejected test case (cases-reject/json_r01_literal_order.ts): an object type whose field order is nondeterministic and that is enumerated is now stored as a dictionary (order_dict in w-pi2), with output matching Node
// An object literal not written in the type's declared order, then output by JSON.stringify: Node outputs in literal order ({"y":1,"x":2}),
// the encoding function is written in declared order and does not match, so it must be explicitly rejected rather than output {"x":2,"y":1}.
interface P { x: number; y: number }
const p: P = { y: 1, x: 2 };
console.log(JSON.stringify(p));
