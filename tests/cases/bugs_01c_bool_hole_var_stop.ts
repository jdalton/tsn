// tsn-expect-stop: a boolean array element read where its type says it is a boolean is a hole
// docs/bugs.md (w-libperf): a hole of a boolean[] stored in a boolean variable cannot be represented: stop explicitly (Node: undefined).
const c = [true, false]; c.length = 3;
console.log(c.length);
const v = c[2];
console.log(v);
