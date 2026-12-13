// valibot's dataset: the parameter type says issues can only be undefined (UnknownDataset), but it is actually changed to an array of problems;
// still pushed and assigned under `// @ts-expect-error` (intersect.ts, set.ts)
interface Issue { message: string; path?: string[] }
interface UnknownDataset { typed?: false; value: unknown; issues?: undefined }
interface SuccessDataset { typed: true; value: number; issues?: undefined }
interface FailureDataset { typed: false; value: unknown; issues: [Issue, ...Issue[]] }
type OutDataset = SuccessDataset | FailureDataset;

function check(dataset: UnknownDataset, n: number): OutDataset {
  if (typeof dataset.value !== "number") {
    const first: Issue = { message: "not a number" };
    // @ts-expect-error
    dataset.issues = [first];
  }
  for (let i = 0; i < n; i++) {
    const issue: Issue = { message: `extra ${i}` };
    if (dataset.issues) {
      // @ts-expect-error
      dataset.issues.push(issue);
    } else {
      // @ts-expect-error
      dataset.issues = [issue];
    }
  }
  // @ts-expect-error
  dataset.typed = !dataset.issues;
  return dataset as unknown as OutDataset;
}
for (const v of [1, "x"]) {
  for (const n of [0, 2]) {
    const r = check({ value: v }, n);
    console.log(r.typed, r.issues ? r.issues.map((x) => x.message).join("|") : "-");
  }
}
