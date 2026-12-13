// expect-error: `setImmediate` is only declared in type declarations
// tsn-types: node
// The global setImmediate has no implementation in tsn yet (an event-loop check phase is needed to order it like Node): refused at compile
// time. It used to compile into a call through a non-existent C variable v_setImmediate (invalid C).
setImmediate(() => {
  console.log("immediate");
});
