// tsn-node-flags: --experimental-transform-types
enum E { A, B }
console.log(E[7] ?? "none", E[1] === undefined, E[9] === undefined, "x" + E[3], E[0]);
const k = E[1];
console.log(k.length, `${E[0]}!`);
