// A literal under `// @ts-expect-error` as the fallback of `||`, its required fields written later
// (micromark's create-tokenizer: `const token: Token = fields || {}`, then type/start, and end on exit).
interface Point { line: number; column: number }
interface Token { type: string; start: Point; end: Point; contentType?: string }
const stack: Token[] = [];
let line = 1;
function enter(type: string, fields?: Omit<Partial<Token>, "type">): Token {
  // @ts-expect-error Patch instead of assign required fields.
  const token: Token = fields || {};
  token.type = type;
  token.start = { line, column: 1 };
  stack.push(token);
  return token;
}
function exit(): Token {
  const token = stack.pop()!;
  token.end = { line: ++line, column: 2 };
  return token;
}
const a = enter("paragraph");
const b = enter("chunk", { contentType: "text" });
console.log(exit() === b, exit() === a, a.type, a.start.line, a.end.line, b.contentType, b.end.line);
