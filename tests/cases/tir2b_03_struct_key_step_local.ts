// `p[key]++` / `p[key] += n` / `++p[key]` on a local small object stored by value, key a literal-union key (struct_lit_index_step /
// struct_lit_index_write on the variable itself).
type K = "a" | "b";
function local(key: K): string {
  const p = { a: 0, b: 0 };
  p[key]++;
  p[key] += 5;
  ++p[key];
  const old = p[key]--;
  return `${p.a},${p.b},${old}`;
}
console.log(local("a"), local("b"));
