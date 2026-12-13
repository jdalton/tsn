// expect-error: error[TSN2031]: conversion between Uint8Array and object / interface type is not supported yet (typed arrays, ArrayBuffer and the like can only be used as their own type)
function len(x: { length: number }): number {
  return x.length;
}
console.log(len(new Uint8Array(3)));
