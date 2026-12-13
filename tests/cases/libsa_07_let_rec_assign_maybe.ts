class N {
  kids: Record<string, N> = Object.create(null)
  name: string
  constructor(name: string) { this.name = name }
  get(k: string): string {
    let next: N
    next = this.kids[k]
    if (!next) {
      next = this.kids[k] = new N(k)
      return 'new ' + next.name
    }
    return 'old ' + next.name
  }
}
const n = new N('root')
console.log(n.get('a'))
console.log(n.get('a'))
console.log(n.get('b'))
