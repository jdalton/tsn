// arr.length = n growing the array: new positions read back as undefined
const a: number[] = []
a.length = 2
console.log(a.length, a[0])
const b: (string | undefined)[] = ["x"]
b.length = 3; b.length = 2
console.log(b.length, b[1], b.join("-"))
