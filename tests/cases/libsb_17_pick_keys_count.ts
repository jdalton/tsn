// es-toolkit pick: `{} as Pick<T, K>` filled per key, then only its keys are counted (Object.keys), not printed.
function pick<T extends Record<string, any>, K extends keyof T>(obj: T, keys: readonly K[]): Pick<T, K> {
  const result = {} as Pick<T, K>;
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    if (Object.hasOwn(obj, key)) {
      result[key] = obj[key];
    }
  }
  return result;
}
let n = 0;
for (let r = 0; r < 3; r++) {
  const o = { a: r, b: "x" + r, c: [1, 2, 3], d: { e: r % 3 } };
  n += Object.keys(pick(o, ["a", "c"])).length;
  const p = pick(o, ["d"]);
  n += Object.keys(p).length + p.d.e;
}
console.log(n);
