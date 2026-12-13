// A `for (let …)` initializer variable that reads a string index and is reassigned from one: at the end of the string the
// read is undefined and ends the loop (yaml's doubleQuotedString, `for (let i = 0, ch = json[i]; ch; ch = json[++i])`).
// It is a maybe variable like a statement-level `let ch = s[i]` (codegen/index.rs find_maybe_vars).
function walk(json: string): string {
  let out = ""
  for (let i = 0, ch = json[i]; ch; ch = json[++i]) {
    if (ch === "\\") out += "!"
    else out += ch
  }
  return out
}
function count(s: string): number {
  let n = 0
  for (let i = 0, c = s[i]; c !== undefined; c = s[++i]) if (c === "a") n++
  return n
}
console.log(walk(JSON.stringify("a\nb")), JSON.stringify(walk("")), count("banana"), count(""))
// an untyped `for (let ch; (ch = s[(i += 1)]); )` (yaml's foldFlowLines): TypeScript's evolving let, string after each write
function fold(text: string): number {
  let i = -1
  let n = 0
  for (let ch; (ch = text[(i += 1)]); ) {
    if (ch === " ") n++
  }
  return n
}
console.log(fold("a b c"), fold(""))
