class Box<T> { v: T; tag: string; constructor(v: T, tag: string) { this.v = v; this.tag = tag } }
function join(a: Box<number>, b: Box<string>): string
function join(a: Box<number>, b: Box<string>, c: Box<boolean>): string
function join(...bs: Box<any>[]): string {
  return bs.map((b) => b.tag + '=' + String(b.v)).join(',')
}
function sum(x: number): number
function sum(x: number, y: number): number
function sum(...xs: number[]): number { return xs.reduce((a, b) => a + b, 0) }
function lab(p: string): string
function lab(p: string, n: number): string
function lab(p: string, ...rest: number[]): string { return p + rest.length + rest.join('') }
console.log(join(new Box(1, 'n'), new Box('s', 'str')))
console.log(join(new Box(1, 'n'), new Box('s', 'str'), new Box(true, 'b')))
console.log(sum(1), sum(1, 2), lab('a'), lab('b', 7))
