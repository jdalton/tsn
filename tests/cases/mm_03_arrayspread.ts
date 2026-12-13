// Spreading arrays with different element types into an array literal: [type, ...xs.map(...)]
type Ext = '!' | '?' | '+' | '*' | '@' | null
const parts: string[] = ['a', 'b']
const mk = (type: Ext): any[] => [type, ...parts.map(p => p + '!')]
console.log(JSON.stringify(mk('!')))
console.log(JSON.stringify(mk(null)))
// A number array spread into a dynamic-value array
const nums: number[] = [1, 2]
const mixed: any[] = ['x', ...nums]
console.log(JSON.stringify(mixed))
// A typed array spread into a dynamic-value array
const ta = Uint8Array.of(7, 8)
const withTa: any[] = ['t', ...ta]
console.log(JSON.stringify(withTa))
// When the spread array is empty, it is just the preceding elements
const empty: string[] = []
const e: any[] = [1, ...empty]
console.log(JSON.stringify(e))
