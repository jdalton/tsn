// A class put into any[], then taken out to call a static method and new (fuse.js's register / createSearcher)
interface Searcher { searchIn(text: string): { isMatch: boolean, score: number } }
class Fuzzy implements Searcher {
  p: string
  constructor(p: string, _o?: any) { this.p = p }
  searchIn(t: string) { return { isMatch: t.includes(this.p), score: 0.5 } }
}
class Exact implements Searcher {
  p: string
  constructor(p: string, o: any) { this.p = o.upper ? p.toUpperCase() : p }
  static condition(p: string, o: any): boolean { return p.startsWith("=") || !!o.exact }
  searchIn(t: string) { return { isMatch: t === this.p.replace(/^=/, ""), score: 0 } }
}
const registered: any[] = []
function register(...args: any[]) { registered.push(...args) }
function createSearcher(pattern: string, options: any): Searcher {
  for (let i = 0; i < registered.length; i++) {
    const cls = registered[i]
    if (cls.condition(pattern, options)) return new cls(pattern, options)
  }
  return new Fuzzy(pattern, options)
}
console.log(JSON.stringify(createSearcher("=ab", {}).searchIn("ab")))
register(Exact)
console.log(JSON.stringify(createSearcher("=ab", {}).searchIn("ab")), JSON.stringify(createSearcher("ab", { exact: true }).searchIn("abc")), JSON.stringify(createSearcher("b", {}).searchIn("abc")))
