// tsn-node-flags: --experimental-transform-types
// Reverse lookup E[n] of a numeric enum (supported by enums.rs after the master merge; this used to be a case explicitly rejected)
enum Color { Red, Green }
const i: number = Date.now() > 0 ? 1 : 0;
console.log(Color[i]);
