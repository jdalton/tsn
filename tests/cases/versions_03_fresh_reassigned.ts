// "Is what is read here the object just created?" is asked per version (ver_def_expr in codegen/versions.rs): the variable was reassigned, but before the last read
// The assigned value is an object written inline. The old rule required "never reassigned anywhere in the whole function", so two / three reported "converting a fixed-field object to a dictionary (Record) is not supported yet".
interface Box { entries: Record<string, number>; tag: string }
function one(tag: string): Box {
  const entries = { a: 1, b: 2 };
  entries.a += tag.length;
  return { entries, tag };
}
function two(tag: string): Box {
  let entries = { a: 1, b: 2 };
  console.log(entries.a + entries.b);
  entries = { a: 10, b: 20 };
  entries.b += tag.length;
  return { entries, tag };
}
// Assigned in a branch: what is read in that branch is exactly what was just created in that branch.
function three(tag: string, big: boolean): Box {
  let entries = { a: 1, b: 2 };
  const n = entries.a + entries.b;
  if (!big) {
    return { entries: { n }, tag };
  } else {
    entries = { a: 100, b: 200 };
    entries.a += n;
    return { entries, tag: tag + "!" };
  }
}
const x = one("xy"), y = two("abc"), z = three("t", true), w = three("t", false);
x.entries.c = 5; y.entries.d = 7; z.entries.e = 9;
console.log(JSON.stringify(x), JSON.stringify(y), JSON.stringify(z), JSON.stringify(w));
