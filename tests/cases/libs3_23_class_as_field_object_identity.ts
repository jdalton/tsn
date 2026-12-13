// It was cases-reject/object_r03_class_snapshot_identity (it needed to copy, and comparing by identity was wrong, so it was rejected).
// Now when a fields-only object type receives a class instance it is handled as an interface (codegen/structiface.rs): the same instance is passed, not copied, and === matches Node
class Box {
  readonly v: number;
  constructor(v: number) { this.v = v; }
}
let last: Box | undefined;
function same(o: { v: number }): boolean {
  return o === last;
}
last = new Box(1);
console.log(same(last));
const b2 = new Box(2)
last = b2
console.log(same(b2), same(new Box(2)))
