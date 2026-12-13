// A labeled loop iterating Map/Set: continue label / break label
const m = new Map<string, number[]>([["a", [1, 2]], ["b", [3, 30]], ["c", [5]], ["d", [7]]])
outer: for (const [k, xs] of m) {
  for (const x of xs) {
    if (x > 10) continue outer
    if (x === 5) break outer
  }
  console.log("done", k)
}
const s = new Set(["x", "yy", "zzz"])
key: for (const w of s.keys()) {
  for (let i = 0; i < w.length; i++) if (i === 1) continue key
  console.log("short", w)
}
