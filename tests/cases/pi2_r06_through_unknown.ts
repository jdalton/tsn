// A formerly rejected test case (cases-reject/json_r06_through_unknown.ts): an object type whose field order is nondeterministic and that is enumerated is now stored as a dictionary (order_dict in w-pi2), with output matching Node
// The literal's own type (y before x) and the interface (x before y) have the same shape: outputting after passing through a function parameter must also be rejected.
interface P { x: number; y: number }
const lit = { y: 1, x: 2 };
function show(p: P): string {
  return JSON.stringify(p);
}
console.log(show(lit), show({ x: 1, y: 2 }));
