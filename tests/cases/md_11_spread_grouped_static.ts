// Spreading a value whose static type is one object type that shares a union struct with others (micromark's attention.ts
// `{ ...events[open][1].end }`, where micromark's Point sits in a union of object types elsewhere): the copied properties are
// those of the static type, checked at runtime against the value's variant.
interface Point { line: number; column: number; offset: number; _index: number; _bufferIndex: number }
interface Token { type: string; start: Point; end: Point }
function describe(x: Point | Token): string {
  return "type" in x ? "token " + x.type : "point " + x.line + ":" + x.column;
}
const now = (line: number, column: number): Point => ({ line, column, offset: column - 1, _index: 0, _bufferIndex: column - 1 });
const tokens: Token[] = [{ type: "a", start: now(1, 1), end: now(2, 4) }];
const start = { ...tokens[0].end };
start.column -= 2;
console.log(JSON.stringify(start), JSON.stringify(tokens[0].end));
console.log(describe(tokens[0]), describe(tokens[0].end), describe(start));
