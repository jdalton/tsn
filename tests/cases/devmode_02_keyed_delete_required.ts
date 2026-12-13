// tsn-build-env: TSN_DEV=1
// tsn dev: `delete result[key]` on a copy of a struct whose key reaches a required field compiled to a runtime stop in the dev pass,
// while the release build merges the copied type with the result type first (the field becomes optional) and runs it
// (es-toolkit's omit, gate dev-libs). The dev pass now counts such a stop and the build is done as a release build.
function omit<T extends Record<string, any>, K extends keyof T>(obj: T, keys: readonly K[]): Omit<T, K> {
  const result = { ...obj };
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    delete result[key];
  }
  return result as Omit<T, K>;
}
function pick<T extends Record<string, any>, K extends keyof T>(obj: T, keys: readonly K[]): Pick<T, K> {
  const result = {} as Pick<T, K>;
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    if (Object.hasOwn(obj, key)) result[key] = obj[key];
  }
  return result;
}
function show(label: string, value: unknown): void {
  console.log(label + ":", JSON.stringify(value));
}
show("pick", pick({ a: 1, b: 2, c: 3 }, ['a', 'c']));
show("omit", omit({ a: 1, b: 2, c: 3 }, ['b']));
