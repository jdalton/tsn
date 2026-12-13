// A side-effect entry: top-level code only, no value exports (a type export does not count).
export type Shape = { n: number };
const s: Shape = { n: 3 };
console.log("side runs", s.n);
