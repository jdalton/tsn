// expect-error: using the built-in global `Map` itself as a value is not supported yet
// docs/bugs.md (12-04 typeof U): a built-in global constructor held as a plain value read a non-existent C variable (invalid C).
const M: any = Map;
console.log(typeof M === "function");
