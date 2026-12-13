type UintArray = Uint8Array | Uint16Array | Uint32Array
type NumberArray = UintArray | number[]
const getUintArray = (max: number) =>
  max <= 0 ? null
  : max <= Math.pow(2, 8) ? Uint8Array
  : max <= Math.pow(2, 16) ? Uint16Array
  : max <= Math.pow(2, 32) ? Uint32Array
  : max <= Number.MAX_SAFE_INTEGER ? ZeroArray
  : null
class ZeroArray extends Array<number> {
  constructor(size: number) {
    super(size)
    this.fill(0)
  }
}
class Stack {
  heap: NumberArray
  length: number
  constructor(max: number, HeapCls: { new (n: number): NumberArray }) {
    this.heap = new HeapCls(max)
    this.length = 0
  }
  push(n: number) { this.heap[this.length++] = n }
  pop(): number { return this.heap[--this.length] as number }
}
class Lists {
  next: NumberArray
  constructor(max: number) {
    const UintArray = max ? getUintArray(max) : Array
    if (!UintArray) throw new TypeError('invalid max value: ' + max)
    this.next = new UintArray(max)
  }
}
for (const max of [0, 3, 300, 70000, 2 ** 33]) {
  const l = new Lists(max === 2 ** 33 ? 4 : max)
  l.next[0] = 1
  l.next[1] = 2
  console.log(max, l.next.length, l.next[0], l.next[1], l.next[2])
  const C = getUintArray(max)
  if (C) {
    const s = new Stack(max === 2 ** 33 ? 4 : max, C)
    s.push(7); s.push(300)
    console.log(s.pop(), s.pop(), s.heap.length)
  }
}
const z = new ZeroArray(3)
z[1] = 5
console.log(z.length, z[0], z[1], z.join(','))
