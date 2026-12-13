// docs/bugs.md (12-04): a class held in an any-typed const (`const U: any = Uint8Array`), then `typeof U` read a non-existent C variable.
const U: any = Uint8Array;
console.log(typeof U, typeof Uint8Array);
