function resolve(node: Record<string, unknown>): Record<string, unknown> {
  for (const key of Object.keys(node)) {
    const child = node[key];
    const resolved = typeof child === "number" ? child * 2 : child;
    if (resolved !== child) Object.defineProperty(node, key, { value: resolved, writable: true, enumerable: true, configurable: true });
  }
  return node;
}
console.log(JSON.stringify(resolve(JSON.parse('{"a":1,"b":"s","c":3}'))));
const parent: unknown = JSON.parse("[1,2]");
const write = (value: unknown) => {
  Object.defineProperty(parent as object, 2, { value, writable: true, enumerable: true, configurable: true });
};
write("three");
console.log(JSON.stringify(parent));
const o = JSON.parse('{"x":1}') as object;
Object.defineProperty(o, "x", { value: 9 });
console.log(JSON.stringify(o));
