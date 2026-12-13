// tsn-expect-stop: a boolean array element read where its type says it is a boolean is a hole
// docs/bugs.md (w-libperf): a hole of a boolean[] read where the type says "boolean" (a for-of variable) cannot be represented: stop explicitly.
const c = [true, false]; c.length = 3;
console.log(c.length);
let k = 0; for (const x of c) if (x === undefined) k++; console.log(k);
