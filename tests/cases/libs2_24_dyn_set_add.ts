// A field of type unknown holds new Set(), then .add is called on it (valibot's set.ts: `dataset.value = new Set(); ... dataset.value.add(v)`)
interface Dataset { typed?: boolean; value: unknown }
function collect(input: Set<unknown>): Dataset {
  const dataset: Dataset = { value: input };
  dataset.value = new Set();
  for (const v of input) {
    const out = typeof v === "number" ? v * 2 : v;
    // @ts-expect-error
    dataset.value.add(out);
  }
  // @ts-expect-error
  dataset.value.add(4).add("z");
  dataset.typed = true;
  return dataset;
}
const r = collect(new Set<unknown>([1, "a", 2, 2, null]));
console.log(r.typed, r.value instanceof Set, [...(r.value as Set<unknown>)].map((x) => String(x)).join(","));
