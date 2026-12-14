import { createParser, type EventSourceMessage } from './upstream/src/index.ts'

const fragments = [
  'The', ' next', ' step', ' is', ' to', ' check', ' the', ' value',
  ' of', ' x', ': ', '"ok"', '.\n', '\n\n', '   ', '42', ' -> ', 'a\\b',
  'résumé', '東京', '完成', ' 🌍', ' Δ', ' ≤ ', ' ✅', 'مرحبا', '🚀',
]

export function run(): string {
  const encoder = new TextEncoder()
  let seed = 0x7e57cafe
  function next(): number {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed >>> 8
  }

  let hash = 2166136261
  let deltas = 0
  let completed = 0
  for (let chat = 0; chat < 224; chat++) {
    const eol = chat % 3 === 0 ? '\r\n' : '\n'
    const count = 64 + next() % 129
    const lines: string[] = []
    let expected = ''
    for (let i = 0; i < count; i++) {
      const token = fragments[next() % fragments.length]
      expected += token
      if (i % 32 === 0) lines.push(': keep-alive', '')
      lines.push('id: ' + i, 'event: delta')
      // Split only at legal JSON whitespace. SSE inserts a newline between data fields.
      const separator = i % 5 === 0 ? eol + 'data: ' : ''
      lines.push('data: {"choices":[{"index":0,' + separator +
        '"delta":{"content":' + JSON.stringify(token) + '}}]}', '')
    }
    lines.push('data: [DONE]', '', '')
    const bytes = encoder.encode(lines.join(eol))

    let received = 0
    let done = false
    let answer = ''
    const parser = createParser({
      onEvent(message: EventSourceMessage) {
        if (done) throw new Error('event after completion')
        if (message.data === '[DONE]') {
          done = true
          return
        }
        if (message.event !== 'delta' || message.id !== String(received)) {
          throw new Error('out of order delta')
        }
        answer += JSON.parse(message.data).choices[0].delta.content
        received++
      },
    })
    // Cut the wire bytes, including inside UTF-8 characters and CRLF pairs.
    const decoder = new TextDecoder()
    for (let start = 0; start < bytes.length;) {
      const end = start + 1 + next() % 96
      parser.feed(decoder.decode(bytes.subarray(start, end), { stream: true }))
      start = end
    }
    parser.feed(decoder.decode())
    if (!done || received !== count || answer !== expected) {
      throw new Error('incomplete chat response')
    }
    deltas += received
    completed++
    for (let i = 0; i < answer.length; i++) {
      hash = Math.imul(hash ^ answer.charCodeAt(i), 16777619)
    }
    hash = Math.imul(hash ^ received, 16777619)
  }
  return completed + '/' + deltas + '/' + (hash >>> 0)
}
