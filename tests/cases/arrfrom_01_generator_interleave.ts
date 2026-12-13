// Array.from(generator, f) calls f while iterating, so the two sides' prints interleave (formerly rejected; see codegen/arrfrom.rs array_from_iter_map).
function* gen() {
  console.log("yield 1");
  yield 1;
  console.log("yield 2");
  yield 2;
}
console.log(Array.from(gen(), (x) => {
  console.log("map", x);
  return x * 2;
}).join(","));
