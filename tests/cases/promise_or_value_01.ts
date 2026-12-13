// `T | Promise<T>` (the SDKs' PromiseOrValue<T>): options handed on either as a value or as a promise of it.
type PromiseOrValue<T> = T | Promise<T>;
interface RequestOptions {
  body?: unknown;
  timeout?: number;
  headers?: Record<string, string>;
}
type FinalRequestOptions = RequestOptions & { method: string; path: string };

async function makeRequest(optionsInput: PromiseOrValue<FinalRequestOptions>): Promise<string> {
  const options = await optionsInput;
  return `${options.method} ${options.path} ${options.timeout ?? "-"} ${JSON.stringify(options.body ?? null)}`;
}

function methodRequest(method: string, path: string, opts?: PromiseOrValue<RequestOptions>): Promise<string> {
  return makeRequest(
    Promise.resolve(opts).then((opts) => {
      return { method, path, ...opts };
    }),
  );
}

function getList(path: string, opts?: PromiseOrValue<RequestOptions>): Promise<string> {
  return makeRequest(opts && "then" in opts ? opts.then((opts) => ({ method: "get", path, ...opts })) : { method: "get", path, ...opts });
}

async function main(): Promise<void> {
  console.log(await methodRequest("post", "/v1/messages", { body: { a: 1 }, timeout: 5 }));
  console.log(await methodRequest("post", "/v1/x", Promise.resolve({ timeout: 7 })));
  console.log(await methodRequest("delete", "/v1/y"));
  console.log(await getList("/v1/models", { timeout: 3 }));
  console.log(await getList("/v1/models", Promise.resolve({ body: "b" })));
  console.log(await getList("/v1/models"));
  console.log(await makeRequest({ method: "put", path: "/z" }));
}
main();
