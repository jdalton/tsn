// A ...rest parameter is not nullable: with fewer arguments it is an empty array; an element type that is a union of string | classes works too; and arguments can still follow a spread argument
class Part {
  name: string
  constructor(name: string) {
    this.name = name
  }
}
class Bag {
  #items: (string | Part)[] = []
  push(...parts: (string | Part)[]) {
    for (const p of parts) this.#items.push(p)
  }
  add(part: string | Part) {
    if (typeof part === 'string') this.push(part)
    else this.push(part)
  }
  show(): string {
    return this.#items.map(p => (typeof p === 'string' ? p : p.name)).join('|')
  }
  count() {
    return this.#items.length
  }
}
const b = new Bag()
b.add('one')
b.add(new Part('two'))
console.log(b.show(), b.count())
const more: (string | Part)[] = ['x', new Part('y')]
b.push(...more, 'z', new Part('w'))
const strs: string[] = ['p', 'q']
b.push(...strs)
console.log(b.show(), b.count())

function sum(...nums: number[]): number {
  let t = 0
  for (const n of nums) t += n
  return t
}
function tag(prefix: string, ...parts: string[]): string {
  return prefix + ':' + parts.join(',')
}
console.log(sum(), sum(1), sum(1, 2, 3), tag('p'), tag('q', 'a', 'b'))
const arrow = (...xs: string[]) => xs.length
console.log(arrow(), arrow('a', 'b'))
const nums = [4, 5]
console.log(sum(...nums), sum(1, ...nums), sum(...nums, 6))
