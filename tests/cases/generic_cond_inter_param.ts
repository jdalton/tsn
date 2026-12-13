// A generic method erased to one copy of code (it implements an interface method) whose parameter is a deferred conditional type intersected with an object
// (pi's ModelsApiStreamOptions<TApi> = ApiStreamOptions<TApi> & ModelsRequestTransforms): the parameter is a dynamic value, fields read by name.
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

interface Models {
  stream<TApi extends Api>(model: Model<TApi>, options?: ModelsApiStreamOptions<TApi>): string;
}

class Runtime implements Models {
  prefix = "rt";
  stream<TApi extends Api>(model: Model<TApi>, options?: ModelsApiStreamOptions<TApi>): string {
    const t = options?.transformHeaders;
    const h = t ? t({ x: "1" }) : {};
    return `${this.prefix}:${model.id}:${model.api}:${options?.maxTokens}:${options?.signal}:${JSON.stringify(h)}`;
  }
}

const m: Models = new Runtime();
console.log(m.stream({ id: "m1", api: "a" }, { maxTokens: 5, temperature: 1 }));
console.log(m.stream({ id: "m2", api: "b" }, { effort: "high", transformHeaders: (h) => { const o: Record<string, string> = { y: h["x"] + "2" }; return o; } }));
console.log(m.stream({ id: "m3", api: "zz" }, { signal: "s" }));
console.log(m.stream({ id: "m4", api: "a" }));
const r = new Runtime();
console.log(r.stream({ id: "m5", api: "b" }, { maxTokens: 9 }));
