// An arrow function stored under a declared function type whose return type is wider than what the arrow returns (the openai SDK's
// internal/request-options.ts FallbackEncoder: returns `{ bodyHeaders: { 'content-type': … }, body: string }` as EncodedContent).
type HeaderValue = string | undefined | null;
type HeadersLike = Headers | readonly HeaderValue[][] | Record<string, HeaderValue | readonly HeaderValue[]> | undefined | null;
type EncodedContent = { bodyHeaders: HeadersLike; body: BodyInit };
type RequestEncoder = (request: { headers: Headers; body: unknown }) => EncodedContent;

export const FallbackEncoder: RequestEncoder = ({ headers, body }) => {
  const encoded = JSON.stringify(body);
  if (headers.has("x-trace")) console.log("trace");
  return {
    bodyHeaders: {
      "content-type": "application/json",
    },
    body: encoded,
  };
};

function send(enc: RequestEncoder, body: unknown): void {
  const { bodyHeaders, body: b } = enc({ headers: new Headers({ "x-trace": "1" }), body });
  const h = new Headers(bodyHeaders as Record<string, string>);
  console.log(h.get("content-type"), typeof b === "string" ? b : "?");
}
send(FallbackEncoder, { a: 1, b: [true, null] });

// the SDK's client.ts: `return { ...this.#encoder({ body, headers }), isStreamingBody: false };`
class Client {
  #encoder: RequestEncoder;
  constructor() {
    this.#encoder = FallbackEncoder;
  }
  build(body: unknown): EncodedContent & { isStreamingBody: boolean } {
    return { ...this.#encoder({ body, headers: new Headers() }), isStreamingBody: false };
  }
}
const r = new Client().build({ z: "q" });
console.log(Object.keys(r).join(","), r.body, r.isStreamingBody);
