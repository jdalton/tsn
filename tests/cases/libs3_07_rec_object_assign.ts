type MatchInfo = { [term: string]: string[] }
const a: MatchInfo = { x: ["1"], "2": ["n"] }
const b: MatchInfo = { y: ["2"], x: ["3"], "1": ["m"] }
const r = Object.assign(a, b)
console.log(r === a, JSON.stringify(a), Object.keys(r).join())
const c: Record<string, number> = {}
Object.assign(c, { k: 1 } as Record<string, number>, { j: 2 } as Record<string, number>)
console.log(JSON.stringify(c))
