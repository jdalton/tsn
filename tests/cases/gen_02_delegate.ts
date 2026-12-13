// yield*: delegate to another generator or array; the return value becomes the value of the yield* expression
function* inner(tag: string) {
  yield tag + '1'
  yield tag + '2'
  return tag.length
}

function* outer() {
  const a = yield* inner('a')
  yield 'after a: ' + a
  const b = yield* inner('bbb')
  yield 'after b: ' + b
  yield* ['x', 'y']
}

for (const s of outer()) console.log(s)

// Recursive yield*: preorder traversal of a tree
type Tree = { name: string; kids: Tree[] }
function* walk(t: Tree, depth: number): Generator<string> {
  yield '  '.repeat(depth) + t.name
  for (const k of t.kids) {
    yield* walk(k, depth + 1)
  }
}
const tree: Tree = { name: 'root', kids: [{ name: 'a', kids: [{ name: 'a1', kids: [] }] }, { name: 'b', kids: [] }] }
for (const line of walk(tree, 0)) console.log(line)
