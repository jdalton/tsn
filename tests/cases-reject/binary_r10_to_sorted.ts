// expect-error: error[TSN2031]: .toSorted() on Uint8Array is not supported yet (or this argument form)
const u = new Uint8Array([3, 1, 2]);
console.log(u.toSorted().join());
