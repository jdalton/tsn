// An object literal of an interface type as a handler's `this` through f.call (mdast-util-from-markdown's compile, where
// `Object.assign({ sliceSerialize: events[index][2].sliceSerialize }, context)` is patched into this literal of the same keys in the same order).
interface Token { type: string; text: string }
interface Data { depth?: number | undefined }
interface Ctx {
  stack: string[];
  data: Data;
  enter(this: Ctx, s: string): undefined;
  sliceSerialize(token: Token): string;
}
type Handle = (this: Ctx, token: Token) => undefined;
function enter(this: Ctx, s: string): undefined { this.stack.push(s); return undefined; }
const handlers: Record<string, Handle> = {
  word(token) { this.enter(this.sliceSerialize(token)); this.data.depth = (this.data.depth ?? 0) + 1; return undefined; },
};
const context: Omit<Ctx, "sliceSerialize"> = { stack: [], data: {}, enter };
const tokens: Token[] = [{ type: "word", text: "alpha" }, { type: "word", text: "beta" }];
const ser = { sliceSerialize: (t: Token) => t.text.toUpperCase() };
for (const t of tokens) {
  const handler = handlers;
  if (Object.hasOwn(handler, t.type)) handler[t.type].call({ sliceSerialize: ser.sliceSerialize, stack: context.stack, data: context.data, enter: context.enter }, t);
}
console.log(context.stack.join(","), context.data.depth);
