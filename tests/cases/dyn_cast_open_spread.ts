// A value cast from a dynamic value to a fixed object type keeps the keys that type does not declare (in JS it is the same object):
// pi's ModelRuntime.stream casts its dynamic provider options to `StreamOptions & ModelsRequestTransforms` and hands them to a generic
// prepareRequest that spreads them into the request, so provider-specific keys (`effort`, `reasoning_effort`) must survive the cast.
type KnownApi = "a" | "b";
type Api = KnownApi | (string & {});
interface StreamOptions { maxTokens?: number; signal?: string; }
interface AOptions extends StreamOptions { temperature?: number; }
interface BOptions extends StreamOptions { effort?: string; }
interface ApiOptionsMap { a: AOptions; b: BOptions; }
type ApiStreamOptions<TApi extends Api> = TApi extends keyof ApiOptionsMap ? ApiOptionsMap[TApi] : StreamOptions & Record<string, unknown>;
interface Transforms { transformHeaders?: (h: Record<string, string>) => Record<string, string>; }
type ModelsApiStreamOptions<TApi extends Api> = ApiStreamOptions<TApi> & Transforms;
interface Model<TApi extends Api> { id: string; api: TApi; }

function prepareRequest<T extends StreamOptions & Transforms>(model: string, options: T | undefined): Record<string, unknown> {
  const req = { ...options, model };
  return req;
}

interface Models {
  stream<TApi extends Api>(model: Model<TApi>, options?: ModelsApiStreamOptions<TApi>): string;
}
class Runtime implements Models {
  stream<TApi extends Api>(model: Model<TApi>, options?: ModelsApiStreamOptions<TApi>): string {
    const base = options as (StreamOptions & Transforms) | undefined;
    const req = prepareRequest(model.id, base);
    const h = base?.transformHeaders ? base.transformHeaders({ x: "1" }) : {};
    return `${base?.maxTokens}:${JSON.stringify(req)}:${Object.keys(req).join(",")}:${JSON.stringify(h)}`;
  }
}
const m: Models = new Runtime();
console.log(m.stream({ id: "m1", api: "a" }, { maxTokens: 5, temperature: 1 }));
console.log(m.stream({ id: "m2", api: "b" }, { effort: "high", maxTokens: 3, transformHeaders: (h) => { const o: Record<string, string> = { y: h["x"] + "2" }; return o; } }));
console.log(m.stream({ id: "m3", api: "zz" }, { signal: "s", reasoning_effort: "low" }));
console.log(m.stream({ id: "m4", api: "a" }));

// The same through JSON: a parsed object cast to a fixed type, then its keys are observed
interface Conf { name: string; level?: number; }
function show(c: Conf): string { return `${c.name}|${Object.keys(c).join(",")}|${JSON.stringify({ ...c, seen: true })}`; }
const c1 = JSON.parse('{"name":"a","extra":[1,2],"level":2}') as Conf;
console.log(show(c1), c1.level);
console.log(show({ name: "lit" }));
