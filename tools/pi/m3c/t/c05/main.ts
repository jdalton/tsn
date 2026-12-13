// `this` in a JSON.stringify replacer is the holder of the item (openai's request-options.ts FallbackEncoder passes it to body
// observers, which compare it with the root object).
interface Observer {
  value(holder: object, key: string, value: unknown): unknown;
  complete(): void;
}
const body = { model: "m", stream: true, nested: { a: 1 }, arr: [1, 2] };
let root: unknown;
let visited = false;
const lines: string[] = [];
const obs: Observer = {
  value(holder, key, value) {
    if (!visited) {
      visited = true;
      root = value;
      lines.push("root " + (value === body));
    } else {
      lines.push(key + " " + (holder === root) + " " + (holder === body.nested) + " " + (holder === body.arr));
    }
    return undefined;
  },
  complete() {
    lines.push("done");
  },
};
const active = [obs];
const out = JSON.stringify(body, function (this: object, key: string, value: unknown): unknown {
  let observed = value;
  for (const o of active) {
    const r = o.value(this, key, observed);
    if (r !== undefined) observed = r;
  }
  return observed;
});
for (const o of active) o.complete();
console.log(out);
console.log(lines.join("\n"));
