// expect-error: error[TSN2022]: array destructuring is only supported on arrays
const u = new Uint8Array([3, 1, 2]);
const [a, b] = u;
console.log(a, b);
