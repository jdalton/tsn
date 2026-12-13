const noop = { exec: () => null } as unknown as RegExp;
const rules = { a: /x(y)/, b: noop };
for (const k of ["a", "b"] as const) {
  const m = rules[k].exec("zxyq");
  console.log(k, m ? m[1] + ":" + m.index : "none");
}
