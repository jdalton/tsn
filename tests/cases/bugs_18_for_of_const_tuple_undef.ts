// docs/bugs.md: for-of over a readonly tuple literal with undefined (`as const`): the literal and the loop variable picked
// their representations independently (invalid C)
for (const s of ["a", "b", undefined] as const) {
  console.log(s === undefined ? "none" : s.toUpperCase());
}
