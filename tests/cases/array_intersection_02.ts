// An intersection of array types (`Block[] & ParsedBlock<T>[]`), as @anthropic-ai/sdk's ParsedMessage<T> = Message & { content: ParsedContentBlock<T>[] }.
interface Block {
  type: "text";
  text: string;
}
type ParsedBlock<T> = Block & { parsed: T | null };
interface Msg {
  id: string;
  content: Block[];
}
type ParsedMsg<T> = Msg & { content: ParsedBlock<T>[] };

class Stream<T> {
  #listeners: ((m: ParsedMsg<T>) => void)[] = [];
  on(f: (m: ParsedMsg<T>) => void): this {
    this.#listeners.push(f);
    return this;
  }
  emit(m: ParsedMsg<T>): void {
    for (const f of this.#listeners) f(m);
  }
}

const s = new Stream<{ n: number }>();
s.on((m) => {
  console.log(m.id, m.content.length);
  for (const b of m.content) console.log(b.type, b.text, JSON.stringify(b.parsed));
  const texts = m.content.map((b) => b.text).join(",");
  console.log(texts);
});
const content: ParsedBlock<{ n: number }>[] = [
  { type: "text", text: "a", parsed: { n: 1 } },
  { type: "text", text: "b", parsed: null },
];
s.emit({ id: "m1", content });
