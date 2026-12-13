// tsn-node-flags: --experimental-transform-types
import { TokenKind, CharCodes, Mode, isWs } from "./kinds.ts";
import * as K from "./kinds.ts";
interface Tok { kind: TokenKind; text: string }
function lex(s: string, mode: Mode): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s.charCodeAt(i);
    if (c === CharCodes.Lt) { out.push({ kind: TokenKind.Open, text: "<" }); i++; }
    else if (c === CharCodes.Gt) { out.push({ kind: TokenKind.Close, text: ">" }); i++; }
    else if (isWs(c)) { i++; }
    else {
      let j = i;
      while (j < s.length && s.charCodeAt(j) !== CharCodes.Lt && s.charCodeAt(j) !== CharCodes.Gt) j++;
      out.push({ kind: mode === Mode.Xml ? TokenKind.Comment : TokenKind.Text, text: s.slice(i, j) });
      i = j;
    }
  }
  return out;
}
for (const t of lex("<a> hi <b>", Mode.Html)) console.log(t.kind, TokenKind[t.kind], t.text);
console.log(JSON.stringify(lex("<x>y", Mode.Xml)));
console.log(K.TokenKind.Comment, K.Mode.Html, K.TokenKind[3], TokenKind[99]);
let state: TokenKind = TokenKind.Open;
state++;
console.log(state, TokenKind[state]);
