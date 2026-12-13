// The fallback member of a discriminated union has an arbitrary string key (marked's Token = Tokens.Text | ... | Tokens.Generic):
// It enters the union group along with the others and is stored by its written fields; it must not be stored separately as a dictionary just because "it has an index signature and also declares fields"
// (otherwise the others cannot convert to it: "converting a fixed-field object to a dictionary is not supported yet").
interface Text { type: 'text'; raw: string; text: string }
interface Space { type: 'space'; raw: string }
interface Generic { [index: string]: any; type: string; raw: string; tokens?: Token[] }
type Token = Text | Space | Generic;

function text(src: string): Text | undefined {
  return src.length > 0 ? { type: 'text', raw: src, text: src.trim() } : undefined;
}
function space(): Space {
  return { type: 'space', raw: '\n' };
}
function lex(src: string[]): Token[] {
  const tokens: Token[] = [];
  let token: Generic | undefined;   // marked's Lexer is written that way: using the fallback member alone as a variable type
  for (const s of src) {
    if (token = text(s)) {
      const last = tokens.at(-1);
      if (last?.type === 'text') {
        last.raw += '\n' + token.raw;
        last.text += '\n' + token.text;
      } else {
        tokens.push(token);
      }
      continue;
    }
    tokens.push(space());
  }
  return tokens;
}
for (const t of lex(['a ', ' b', '', 'c'])) {
  console.log(t.type, JSON.stringify(t.raw), t.type === 'text' ? JSON.stringify(t.text) : '-');
}
