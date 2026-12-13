function wrap(str: string, w: number, sep: string) {
  const n = Math.ceil(str.length / w)
  const lines = new Array(n)
  for (let i = 0, o = 0; i < n; ++i, o += w) lines[i] = str.substr(o, w)
  return lines.length + '|' + lines.join(sep)
}
console.log(wrap('abcdefghij', 3, '\n'))
console.log(wrap('', 4, ' '))
function partial() {
  const a = new Array(4)
  a[1] = 'x'
  a[3] = 7
  return a.join('-') + ' ' + a.length
}
console.log(partial())
