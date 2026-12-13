// expect-error: error[TSN2031]: the arguments of Uint8Array.of(...) must be numbers (in a program written in TypeScript this must be a number)
// .of(...) is now supported, but the arguments must be numbers (the compiler needs to know which type represents the elements). Arguments like strings are ToNumber'd first in Node.
const u = Uint8Array.of(1, "2" as any);
console.log(u.length);
