import { TextDocument } from './upstream/textDocument/src/main.ts'

// Simulate incremental LSP edits in a multilingual TypeScript file. Include
// line splits, CRLF and non-BMP characters (LSP positions use UTF-16).
export function run(): string {
  const lines: string[] = []
  for (let i = 0; i < 1600; i++) lines.push('const row' + i + ' = "编辑 🐋 ' + (i % 79) + '";')
  const original = lines.join('\r\n')
  let digest = 0
  let edits = 0
  for (let session = 0; session < 24; session++) {
    let doc = TextDocument.create('file:///rows.ts', 'typescript', 0, original)
    for (let step = 1; step <= 120; step++) {
      const line = (step * 137 + session * 37) % doc.lineCount
      const start = { line, character: 0 }
      const end = { line, character: step % 5 === 0 ? 5 : 0 }
      const text = step % 7 === 0 ? '// 注释 🐋\r\n' : 'let '
      doc = TextDocument.update(doc, [{ range: { start, end }, text }], step)
      for (let j = 0; j < 20; j++) {
        const pos = { line: (line + j * 53) % doc.lineCount, character: 3 }
        const offset = doc.offsetAt(pos)
        const back = doc.positionAt(offset)
        if (back.line !== pos.line || back.character !== 3) throw new Error('position drift')
        digest = (Math.imul(digest, 31) + offset) >>> 0
      }
      edits++
    }
    const text = doc.getText()
    if (doc.lineCount !== 1617 || doc.version !== 120) throw new Error('lost edit')
    for (let k = 0; k < text.length; k++) digest = (Math.imul(digest, 31) + text.charCodeAt(k)) >>> 0
  }
  return edits + '/' + digest
}
