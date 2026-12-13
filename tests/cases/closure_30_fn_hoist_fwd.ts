// Function declaration hoisting: an inner function written earlier calls an inner function declared later (@noble/curves's pointFromBytes → weierstrassEquation)
function make(k: number) {
  function first(x: number): number {
    return second(x) + 1;
  }
  const mul = k * 2;
  function second(x: number): number {
    return x * mul;
  }
  const arrow = (x: number) => third(x);
  function third(x: number): number { return x - k; }
  return [first(5), second(2), arrow(10)];
}
console.log(make(3).join(","), make(4).join(","));
