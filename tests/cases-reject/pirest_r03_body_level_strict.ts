// expect-error: Object.setPrototypeOf
// The suites run with TSN_STRICT_UNSUPPORTED=1 (tests/shard.sh): the body-level mode is off and the statement is refused at compile time.
class P {
  a = 1;
}
function change(x: number, o: P, q: object): number {
  if (x > 1) {
    Object.setPrototypeOf(o, q);
  }
  return x;
}
console.log(change(1, new P(), {}));
