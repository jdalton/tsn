// @msgpack/msgpack ExtensionCodec: a generic class implementing a generic object type alias with methods, held by a static field typed as the alias
type CodecType<C> = {
  __brand?: C;
  tryToEncode(object: unknown, context: C): number[] | null;
  decode(data: number[], context: C): unknown;
};
class Codec<C = undefined> implements CodecType<C> {
  public static readonly defaultCodec: CodecType<undefined> = new Codec();
  __brand?: C;
  private readonly encoders: Array<((o: unknown, c: C) => number[] | null) | undefined> = [];
  register(f: (o: unknown, c: C) => number[] | null) { this.encoders.push(f); }
  public tryToEncode(object: unknown, context: C): number[] | null {
    for (const e of this.encoders) { const r = e?.(object, context); if (r != null) return r; }
    return typeof object === "number" ? [object] : null;
  }
  public decode(data: number[], context: C): unknown { return data.length === 1 ? data[0] : context; }
}
class Enc<C = undefined> {
  private readonly codec: CodecType<C>;
  private readonly context: C | undefined;
  constructor(codec?: CodecType<C>, context?: C) {
    this.codec = codec ?? (Codec.defaultCodec as CodecType<any>);
    this.context = context;
  }
  enc(o: unknown) { return this.codec.tryToEncode(o, this.context as C); }
}
console.log(JSON.stringify(new Enc().enc(5)), JSON.stringify(new Enc().enc("x")));
const c = new Codec<string>();
c.register((o) => (o === "x" ? [120] : null));
console.log(JSON.stringify(new Enc<string>(c, "ctx").enc("x")), c.decode([], "ctx"), Codec.defaultCodec.decode([7], undefined));
