import diffSequence from './upstream/packages/diff-sequences/src/index.ts'

// Review a batch of generated route files. Repeated context lines, scattered
// edits and moved blocks force ambiguous matches in both directions.
export function run(): string {
  let matches = 0
  let chunks = 0
  let digest = 0
  for (let file = 0; file < 100; file++) {
    const before: string[] = []
    const after: string[] = []
    for (let i = 0; i < 400; i++) {
      const route = '  get("/v' + (file % 3) + '/item/' + i + '", show' + i + ')'
      const block = [route, '  checkPermissions()', '  sendResult()', '']
      before.push(...block)
      if ((i + file) % 17 === 0) continue
      after.push(route)
      if ((i + file) % 13 === 0) after.push('  audit(' + i + ')')
      after.push((i + file) % 11 === 0 ? '  checkAdmin()' : block[1], block[2], '')
    }
    const moved = after.splice(120 + file, 24)
    after.splice(1010, 0, ...moved)
    const a = file % 2 ? before : after
    const b = file % 2 ? after : before
    let x = 0
    let y = 0
    diffSequence(a.length, b.length, (i, j) => a[i] === b[j], (n, i, j) => {
      if (i < x || j < y || n <= 0) throw new Error('overlapping edit')
      for (let k = 0; k < n; k++) {
        if (a[i + k] !== b[j + k]) throw new Error('bad match')
      }
      x = i + n
      y = j + n
      matches += n
      chunks++
      digest = (Math.imul(digest, 31) + i * 7 + j * 13 + n) >>> 0
    })
  }
  if (matches < 130000 || chunks < 1000) throw new Error('empty diff')
  return matches + '/' + chunks + '/' + digest
}
