// es-toolkit pick: `{} as Pick<T, K>` filled per key, then printed by JSON.stringify (keys exist only once written, in write order)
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
console.log(JSON.stringify(pick({ a: 1, b: 2, c: 3 }, ['c', 'a'])));
const p = pick({ x: 's', y: true, z: 0 }, ['y']);
console.log(JSON.stringify(p), p.y);
function show(label: string, value: unknown): void {
  console.log(label + ":", JSON.stringify(value));
}
show("pick", pick({ m: 1, n: "2", o: [3] }, ["o", "m"]));
