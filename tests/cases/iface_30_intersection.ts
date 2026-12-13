// An intersection of an interface with methods and an object type (yaml's `export const nullTag: ScalarTag & { test: RegExp } = {...}`):
// It is still an interface dispatched by member name, and the extra fields can also be read.
interface Tag {
  tag: string
  test?: RegExp
  identify?: (v: unknown) => boolean
  resolve(s: string): unknown
}
const nullTag: Tag & { test: RegExp } = {
  identify: v => v == null,
  tag: "null",
  test: /^(?:~|null)?$/,
  resolve: () => null
}
const boolTag: Tag & { identify(v: unknown): boolean; test: RegExp } = {
  identify: v => typeof v === "boolean",
  tag: "bool",
  test: /^(?:true|false)$/,
  resolve: s => s === "true"
}
const tags: Tag[] = [nullTag, boolTag]
for (const s of ["~", "true", "x"]) {
  for (const t of tags) {
    if (t.test && t.test.test(s)) console.log(s, t.tag, t.resolve(s))
  }
}
console.log(nullTag.test.test("null"), boolTag.identify(true), boolTag.identify(1))
