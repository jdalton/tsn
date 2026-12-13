const STAGE = Symbol.for("app.directUploadStage");
class HttpStatusError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "HttpStatusError";
    this.status = status;
  }
}
function tagStage<E extends Error>(err: E, stage: string): E {
  Object.defineProperty(err, STAGE, { value: stage, enumerable: false });
  return err;
}
const inner = new HttpStatusError(503, "upstream");
const outer = tagStage(new Error("upload failed (503)", { cause: inner }), "put");
const chain: unknown[] = [];
for (let e: unknown = outer; e && chain.length < 5; e = (e as { cause?: unknown }).cause) chain.push(e);
console.log(chain.length, chain.map((e) => (e as Error).name).join(">"));
const http = chain.find((e): e is HttpStatusError => e instanceof HttpStatusError);
console.log(http?.status, (outer as unknown as Record<symbol, unknown>)[STAGE], Object.keys(outer).length, JSON.stringify(outer));
console.log(Object.getOwnPropertySymbols(outer).length, String(Object.getOwnPropertySymbols(outer)[0]), STAGE === Symbol.for("app.directUploadStage"));
console.log(String(outer), outer instanceof Error, inner instanceof Error, Object.prototype.toString.call(inner));
