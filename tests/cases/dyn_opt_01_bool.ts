// An optional field whose type is boolean | 'key' (represented as a nullable dynamic value): an object literal puts a boolean, a number, or nothing
interface Tag {
  default?: boolean | "key"
  n?: number | string
  tag: string
}
const tags: Tag[] = [{ default: true, tag: "a" }, { default: "key", tag: "b", n: 3 }, { tag: "c", n: "x" }]
for (const t of tags) {
  console.log(t.tag, t.default === true, t.default === "key", t.default === undefined, typeof t.n)
}
const d: boolean | "key" | undefined = tags.length > 2 ? false : undefined
console.log(d)
