// A named read on a dynamic value holding a string: a name that is not on String.prototype / Object.prototype reads undefined
// (micromark-util-combine-extensions reads `list[i].add` on every item; `disable: {null: ['codeIndented']}` items are strings).
const items: unknown[] = ['codeIndented', 42, { add: 'after' }, 'x']
const after: unknown[] = []
const before: unknown[] = []
for (let i = 0; i < items.length; i++) {
  // @ts-expect-error Looks like an object.
  ;(items[i].add === 'after' ? after : before).push(items[i])
}
console.log(JSON.stringify(before), JSON.stringify(after))
