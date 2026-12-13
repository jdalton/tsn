// Originally cases-reject/binary_r03_array_like (explicitly reject when an ArrayLike<number> parameter was not supported yet); once ArrayLike is represented as a dynamic value it compiles, and the output matches Node
function len(x: ArrayLike<number>): number {
  return x.length;
}
console.log(len(new Uint8Array(3)));
