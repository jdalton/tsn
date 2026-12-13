// Web stream types that no compiled value can have, in signatures only (openai SDK: shims.ts `makeReadableStream(...args:
// ConstructorParameters<typeof ReadableStream>)` whose UnderlyingSource callbacks take a ReadableStreamController, and
// result-artifacts.ts `download({ to: WritableStream<Uint8Array> })`): dynamic values (src/codegen/novalue.rs).
type Args = ConstructorParameters<typeof ReadableStream>;
function count(...args: Args): string {
  const src = args[0];
  const hw = args[1] !== undefined ? args[1].highWaterMark : undefined;
  return `${src !== undefined && src.start !== undefined ? "start" : "-"} ${hw}`;
}
console.log(count());
console.log(count({ start() {} }));
console.log(count({ async pull(c: any) {} }, { highWaterMark: 1 }));

interface Sink { name: string; to?: WritableStream<Uint8Array> }
function describe(s: Sink): string { return s.to === undefined ? `${s.name}: none` : `${s.name}: stream`; }
console.log(describe({ name: "a" }));

class Dl {
  async download(p: { path: string; to: WritableStream<Uint8Array> }): Promise<string> { return p.path; }
}
console.log(typeof new Dl().download);
