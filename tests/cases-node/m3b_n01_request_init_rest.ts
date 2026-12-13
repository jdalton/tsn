// 库：esnext
// openai client.ts fetchWithTimeout: the rest of a destructured RequestInit (undici's, with `dispatcher?: Dispatcher`) spread into
// the options passed to fetch.
function opts(init: RequestInit | undefined): RequestInit {
  const { signal, method, ...options } = init || {};
  const fetchOptions: RequestInit = {
    signal: signal ?? null,
    ...(options.body instanceof ReadableStream ? { duplex: "half" } : {}),
    method: "GET",
    ...options,
  };
  if (method) fetchOptions.method = method.toUpperCase();
  return fetchOptions;
}
const a = opts({ method: "post", headers: { "x-a": "1" }, body: "hi" });
console.log(a.method, JSON.stringify(a.headers), JSON.stringify(a.body), a.signal === null);
const b = opts(undefined);
console.log(b.method, b.headers === undefined, b.body === undefined);
