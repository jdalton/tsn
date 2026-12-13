// expect-error: error[TSN2031]: .entries() on Uint8Array is not supported yet (or this argument form)
const u = new Uint8Array([3, 1, 2]);
for (const [i, v] of u.entries()) console.log(i, v);
