// ||= and &&= on dictionary keys (hono's trie-router: `curNode.#children[key] ||= new Node()`).
class N {
  kids: Record<string, N> = Object.create(null)
  name: string
  constructor(name: string) { this.name = name }
}
const root = new N('root')
const a = (root.kids['a'] ||= new N('a'))
const a2 = (root.kids['a'] ||= new N('a2'))
console.log(a === a2, a.name, Object.keys(root.kids).join(','))
const counts: Record<string, number> = { x: 0, y: 2 }
counts['x'] ||= 5
counts['y'] ||= 9
counts['z'] ||= 1
counts['y'] &&= 4
counts['x'] &&= 8
counts["w"] &&= 3
console.log(JSON.stringify(counts))
const names: Record<string, string | undefined> = {}
names['p'] &&= 'no'
names['q'] = ''
names['q'] ||= 'yes'
console.log(JSON.stringify(names), 'p' in names)
