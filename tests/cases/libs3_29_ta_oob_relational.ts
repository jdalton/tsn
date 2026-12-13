// undefined read out-of-bounds from a typed array is stored in a variable and later only used in comparisons (minisearch's fuzzySearch's minDistance): like NaN, all comparisons are false
const m = new Uint8Array(6).fill(9)
for (let j = 0; j < 3; ++j) m[j] = j
function scan(rows: number, n: number): string {
  const out: string[] = []
  for (let i = 0; i < rows; i++) {
    const off = n * i
    let minDistance = m[off]
    for (let j = 0; j < n; ++j) {
      const ins = m[off + j] + 1
      const dist = m[off + j + 1] = Math.min(ins, 7)
      if (dist < minDistance) minDistance = dist
    }
    out.push(minDistance > 5 ? "big" : "ok" + (minDistance <= 1 ? "-small" : ""))
  }
  return out.join(",")
}
console.log(scan(4, 3), Array.from(m).join(""))
