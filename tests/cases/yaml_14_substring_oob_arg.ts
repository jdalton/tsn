// yaml's prettifyError: `src.substring(lc.lineStarts[line - 1], lc.lineStarts[line])`,
// On the last line, lineStarts[line] is out of range and thus undefined; substring treats it as not passed (to the end).
const src = 'ab\ncde\nfghi'
const starts: number[] = [0]
for (let i = 0; i < src.length; i++) if (src[i] === '\n') starts.push(i + 1)
for (let line = 1; line <= starts.length; line++) {
  console.log(line, JSON.stringify(src.substring(starts[line - 1], starts[line])), JSON.stringify(src.slice(starts[line - 1], starts[line])))
}
