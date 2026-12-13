// Indexing an object by a key whose type is a union of string literals naming fields of one type, then calling the result
// (micromark-util-subtokenize: `context.parser[token.contentType](token.start)`, where contentType is optional).
type ContentType = "content" | "document" | "flow" | "string" | "text";
type Create = (from?: number) => string;
interface Parser { lazy: Record<number, boolean>; content: Create; document: Create; flow: Create; string: Create; text: Create }
interface Token { type: string; start: number; contentType?: ContentType | undefined }
interface Ctx { parser: Parser }
type Event = ["enter" | "exit", Token, Ctx];
const mk = (name: string): Create => (from) => name + "@" + (from ?? 0);
const parser: Parser = { lazy: {}, content: mk("content"), document: mk("document"), flow: mk("flow"), string: mk("string"), text: mk("text") };
const kinds: ContentType[] = ["text", "flow", "string", "content", "document"];
const events: Event[] = kinds.map((k, i) => ["enter", { type: "chunk", start: i, contentType: k }, { parser }]);
for (const k of kinds) {
  console.log(parser[k](k.length));
  const f = parser[k];
  console.log(f());
}
for (const ev of events) {
  const token = ev[1];
  const context = ev[2];
  // @ts-expect-error: contentType may be undefined (micromark only reaches here for tokens that have one)
  console.log(context.parser[token.contentType](token.start));
}
