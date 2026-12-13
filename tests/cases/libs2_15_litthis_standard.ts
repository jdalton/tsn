// valibot's shape: method names with ~, method types written as function-typed properties; ThisType; _standardSchema adds a property to the object
interface Issue {
  kind: string;
  expected: string;
  received: string;
}
interface Dataset {
  value: unknown;
  typed?: boolean;
  issues?: Issue[];
}
interface BaseSchema {
  readonly kind: "schema";
  readonly type: string;
  readonly expects: string;
  readonly message: string | undefined;
  readonly "~standard": { version: number; validate: (v: unknown) => Dataset };
  readonly "~run": (dataset: Dataset, lang: string) => Dataset;
}
function addIssue(ctx: { type: string; expects: string; message: string | undefined }, dataset: Dataset, lang: string) {
  const issue: Issue = { kind: ctx.type, expected: ctx.expects, received: typeof dataset.value };
  if (dataset.issues) dataset.issues.push(issue);
  else dataset.issues = [issue];
  if (ctx.message) issue.expected = ctx.message + "/" + lang;
}
function standard<T extends BaseSchema>(schema: Omit<T, "~standard"> & ThisType<T>): T {
  // @ts-expect-error
  schema["~standard"] = { version: 1, validate: (value: unknown) => schema["~run"]({ value }, "en") };
  return schema as T;
}
interface StringSchema extends BaseSchema {
  readonly type: "string";
}
interface NumberSchema extends BaseSchema {
  readonly type: "number";
}
function string(message?: string): StringSchema {
  return standard({
    kind: "schema",
    type: "string",
    expects: "string",
    message,
    "~run"(dataset, lang) {
      if (typeof dataset.value === "string") dataset.typed = true;
      else addIssue(this, dataset, lang);
      return dataset;
    },
  });
}
function number(message?: string): NumberSchema {
  return standard({
    kind: "schema",
    type: "number",
    expects: "number",
    message,
    "~run"(dataset, lang) {
      if (typeof dataset.value === "number") dataset.typed = true;
      else addIssue(this, dataset, lang);
      return dataset;
    },
  });
}
function parse(schema: BaseSchema, v: unknown): string {
  const d = schema["~run"]({ value: v }, "zh");
  return d.issues ? "fail " + d.issues.map((i) => i.kind + ">" + i.expected + "<" + i.received).join(";") : "ok " + String(d.value);
}
function withMessage<T extends BaseSchema>(schema: T, message: string): T {
  return standard<T>({
    ...schema,
    message,
  });
}
const all: BaseSchema[] = [string(), number("need num"), withMessage(string(), "custom")];
for (const s of all) {
  console.log(s.type, parse(s, "x"), parse(s, 3));
  const r = s["~standard"].validate(true);
  console.log(s["~standard"].version, r.typed ?? false, r.issues?.length);
}
