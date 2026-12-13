// Destructuring a dynamic import, `const { n, label } = await import("./m.ts")`: the contextual type of import() is the binding pattern's
// object type, not Promise<T>; asking it for type arguments was an internal compiler error (as_type_reference: wrong type data).
async function main() {
  const { n, label, twice } = await import("./m.ts");
  console.log(n, label, twice(n));
  const { n: again } = await import("./m.ts");
  console.log(again === n);
}
main();
