// valibot's shape: the issue interface references itself (a variable-length tuple), and appears in the same union as other issues;
// the issue inside a generic function carries an undetermined type parameter
interface Config<TIssue extends BaseIssue<unknown>> {
  readonly lang?: string | undefined;
  readonly message?: ((issue: TIssue) => string) | string | undefined;
}
interface BaseIssue<TInput> extends Config<BaseIssue<TInput>> {
  readonly kind: "schema" | "validation";
  readonly input: TInput;
  readonly message: string;
  readonly issues?: [BaseIssue<TInput>, ...BaseIssue<TInput>[]] | undefined;
}
interface StringIssue extends BaseIssue<unknown> {
  readonly kind: "schema";
  readonly expected: string;
}
interface Dataset {
  typed: boolean;
  value: unknown;
  issues?: [BaseIssue<unknown>, ...BaseIssue<unknown>[]];
}
function addIssue(d: Dataset, issue: BaseIssue<unknown> | StringIssue): void {
  if (d.issues) d.issues.push(issue);
  else d.issues = [issue];
}
function wrap<TInput>(input: TInput, inner: [BaseIssue<TInput>, ...BaseIssue<TInput>[]]): BaseIssue<TInput> {
  return { kind: "schema", input, message: "outer", issues: inner };
}
const d: Dataset = { typed: false, value: 1 };
addIssue(d, { kind: "validation", input: 1, message: "m1" });
const s: StringIssue = { kind: "schema", input: 2, message: "m2", expected: "string" };
addIssue(d, s);
const w = wrap<unknown>(3, [d.issues![0]]);
const w2 = wrap("s", [{ kind: "validation", input: "t", message: "m3" }]);
console.log(w2.input, w2.issues?.[0].message);
console.log(d.issues?.length, d.issues?.[0].message, d.issues?.[1].kind, w.issues?.[0].message, w.input);
