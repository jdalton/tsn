type NA = Uint8Array | Uint16Array | Uint32Array | number[]
function mk(n: number): NA {
  return n === 0 ? [] : n < 256 ? new Uint8Array(n) : n < 65536 ? new Uint16Array(n) : new Uint32Array(n)
}
for (const n of [0, 4, 300, 70000]) {
  const a = mk(n)
  a[0] = 7
  a[1] = a[0] + 1
  console.log(n, a.length, a[0], a[1])
}
const base: number[] = [1, 2]
const u: NA = base
base.push(3)
console.log(u.length, u[2], u[5])
u[3] = 9
console.log(base.length, base[3])
const t: NA = new Uint8Array(2)
t[0] = 300
console.log(t[0], t[2], t.length)
