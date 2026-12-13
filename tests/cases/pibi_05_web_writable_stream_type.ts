// The web WritableStream as a type (openai's lib/beta/agents/result-artifacts.ts: `download(params: { path: string; to: WritableStream<Uint8Array> })`):
// tsn has no web streams, so no value of the type can exist; a class or function merely mentioning it in a signature compiles.
class Artifacts {
  readonly name: string;
  constructor(name: string) {
    this.name = name;
  }
  describe(params: { path: string; to?: WritableStream<Uint8Array> }): string {
    return `${this.name}:${params.path}:${params.to === undefined ? "no sink" : "sink"}`;
  }
}
function sinkOf(w: WritableStream<Uint8Array> | undefined): string {
  return w === undefined ? "none" : "some";
}
const a = new Artifacts("art");
console.log(a.describe({ path: "/x" }), sinkOf(undefined));
const maybe: unknown = {};
console.log(maybe instanceof WritableStream);
