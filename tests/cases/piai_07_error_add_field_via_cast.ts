// pi's retryGoogleRequest (api/google-shared.ts): the GenAI SDK's ApiError has `status` but no `headers`, so the catch adds the missing field
// through a cast, `(error as { headers?: Headers }).headers = undefined`, and the shared retry policy (utils/provider-retry.ts) then
// recognises it with `"status" in error && "headers" in error`. The write must land on the error object itself (it is rethrown), not on a copy.
class Hdrs {
  private readonly m: Record<string, string>;
  constructor(m: Record<string, string>) { this.m = m; }
  get(k: string): string | null { return this.m[k] ?? null; }
}
class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}
interface ProviderError extends Error {
  status: number | undefined;
  headers: Hdrs | undefined;
}
function isProviderError(error: unknown): error is ProviderError {
  if (!(error instanceof Error) || !("status" in error) || !("headers" in error)) return false;
  return (error.status === undefined || typeof error.status === "number") && (error.headers === undefined || error.headers instanceof Hdrs);
}
async function wrap<T>(request: () => Promise<T>): Promise<T> {
  try {
    return await request();
  } catch (error) {
    if (error instanceof Error && "status" in error && !("headers" in error)) {
      (error as { headers?: Hdrs }).headers = undefined;
    }
    throw error;
  }
}
async function main(): Promise<void> {
  const cases: (() => Promise<string>)[] = [
    async () => { throw new ApiError("bad request", 400); },
    async () => { throw new Error("plain"); },
    async () => "ok",
  ];
  for (const c of cases) {
    try {
      console.log("value", await wrap(c));
    } catch (e) {
      const pe = isProviderError(e);
      console.log(pe, e instanceof Error && "headers" in e, pe ? e.status : "-", pe ? String(e.headers?.get("retry-after")) : "-", (e as Error).message);
    }
  }
}
main();
