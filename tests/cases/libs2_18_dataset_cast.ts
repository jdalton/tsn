// valibot's dataset: after UnknownDataset's typed is changed, it is handed out `as OutputDataset` (the same object);
// dataset.issues?.push(...) on something narrowed to undefined; push on an array inside unknown; a schema with ~ in its property name inside a union
interface Issue {
  kind: string;
  path?: string[];
}
interface UnknownDataset {
  typed?: false;
  value: unknown;
  issues?: undefined;
}
interface SuccessDataset<T> {
  typed: true;
  value: T;
  issues?: undefined;
}
interface FailureDataset {
  typed: false;
  value: unknown;
  issues: [Issue, ...Issue[]];
}
type OutputDataset<T> = SuccessDataset<T> | FailureDataset;
interface Schema {
  readonly kind: "schema";
  readonly type: string;
  readonly "~run": (d: UnknownDataset) => OutputDataset<unknown>;
}
interface Wrapped extends Schema {
  readonly item: Schema;
}
function addIssue(dataset: UnknownDataset | OutputDataset<unknown>, kind: string): void {
  const issue: Issue = { kind };
  dataset.typed = false;
  if (dataset.issues) {
    dataset.issues.push(issue);
  } else {
    // @ts-expect-error
    dataset.issues = [issue];
  }
}
const str: Schema = {
  kind: "schema",
  type: "string",
  "~run"(dataset) {
    if (typeof dataset.value === "string") {
      // @ts-expect-error
      dataset.typed = true;
    } else {
      addIssue(dataset, "type");
    }
    // @ts-expect-error
    return dataset as OutputDataset<string>;
  },
};
function array(item: Schema): Wrapped {
  return {
    kind: "schema",
    type: "array",
    item,
    "~run"(dataset) {
      const input = dataset.value;
      if (Array.isArray(input)) {
        // @ts-expect-error
        dataset.typed = true;
        dataset.value = [];
        for (let key = 0; key < input.length; key++) {
          const r = this.item["~run"]({ value: input[key] });
          if (r.issues) {
            for (const issue of r.issues) {
              issue.path = [String(key)];
              // @ts-expect-error
              dataset.issues?.push(issue);
            }
            if (!dataset.issues) {
              // @ts-expect-error
              dataset.issues = r.issues;
            }
          }
          // @ts-expect-error
          dataset.value.push(r.value);
        }
      } else {
        addIssue(dataset, "array");
      }
      // @ts-expect-error
      return dataset as OutputDataset<unknown[]>;
    },
  };
}
const schemas: Schema[] = [str, array(str), array(array(str))];
const inputs: unknown[] = ["x", ["a", "b"], ["a", 1, 2], [["q"], ["r", 3]], 5];
for (const s of schemas) {
  for (const v of inputs) {
    const d = s["~run"]({ value: v });
    console.log(s.type, JSON.stringify(v), d.typed === true, JSON.stringify(d.value), d.issues ? d.issues.map((i) => i.kind + "@" + (i.path ?? []).join(".")).join(",") : "-");
  }
}
