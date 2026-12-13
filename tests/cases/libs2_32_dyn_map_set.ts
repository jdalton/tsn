// A field of type unknown holds new Map(), then .set is called on it (valibot's map.ts: `dataset.value = new Map(); ... dataset.value.set(k, v)`)
interface Dataset { value: unknown }
function collect(input: Map<unknown, unknown>): Dataset {
  const dataset: Dataset = { value: input };
  dataset.value = new Map();
  for (const [k, v] of input) {
    // @ts-expect-error
    dataset.value.set(k, typeof v === "number" ? v + 1 : v);
  }
  // @ts-expect-error
  dataset.value.set("z", 0).set("k", "again");
  return dataset;
}
const r = collect(new Map<unknown, unknown>([["k", 1], [2, "two"]]));
console.log(JSON.stringify([...(r.value as Map<unknown, unknown>)]));
