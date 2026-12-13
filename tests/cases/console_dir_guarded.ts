// console.dir cannot reproduce Node's format: compile it through, and stop explicitly when actually reached (yaml's composer only calls it when LOG_STREAM is set)
const flags: Record<string, string | undefined> = {}
const LOG_STREAM = flags["LOG_STREAM"]
function step(tok: { type: string; source: string }): string {
  if (LOG_STREAM) console.dir(tok, { depth: null })
  return tok.type + ':' + tok.source
}
console.log(step({ type: 'scalar', source: 'a' }), step({ type: 'map', source: '{' }))
