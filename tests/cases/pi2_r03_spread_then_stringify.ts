// A formerly rejected test case (cases-reject/json_r03_spread_then_stringify.ts): an object type whose field order is nondeterministic and that is enumerated is now stored as a dictionary (order_dict in w-pi2), with output matching Node
// An object literal with a spread: the key order depends on the spread object and is nondeterministic.
interface P { x: number; y?: number }
const a: P = { x: 1 };
const b: P = { y: 5, ...a };
console.log(JSON.stringify(b));
