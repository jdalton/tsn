// tsn-node-flags: --experimental-transform-types
enum H { A = 1, B = "b" }
const x: H = [H.A, H.B][1];
console.log(x, H.A, H.B);
