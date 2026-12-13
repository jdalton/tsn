// yaml's lexer: `function isEmpty(ch: string) { switch (ch) { case undefined: ... } }`,
// Some calls pass a regex group (possibly undefined) in: the switch compares undefined faithfully and does not stop as if it were "definitely a value".
function isEmpty(ch: string) {
  switch (ch) {
    case undefined:
    case ' ':
    case '\n':
      return true
    default:
      return false
  }
}
for (const s of ['a b', 'ab', 'a']) {
  const m = /^(a)(b)?/.exec(s)
  if (m) console.log(s, isEmpty(m[2]), isEmpty(s[1]), isEmpty(m[1]))
}
