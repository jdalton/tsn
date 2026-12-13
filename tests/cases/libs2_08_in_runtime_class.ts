// key in on a class instance: the key is a hard-coded string, and the instance is one of several classes (hono's `'headers' in request`, `'getResponse' in err`)
interface ResponseError extends Error { getResponse: () => string }
class HttpErr extends Error {
  status: number;
  constructor(status: number) { super("http " + status); this.status = status; }
  getResponse(): string { return "resp " + this.status; }
}
class Req { headers: Map<string, string> = new Map(); }
class Wrapper { raw: Req; constructor(r: Req) { this.raw = r; } header(n: string) { return this.raw.headers.get(n); } }
function handle(err: Error | ResponseError): string {
  if ("getResponse" in err) return err.getResponse();
  return "plain " + err.message;
}
const isRaw = (r: Wrapper | Req): r is Req => "headers" in r;
console.log(handle(new HttpErr(418)), handle(new Error("x")), handle(new TypeError("t")));
const req = new Req();
console.log(isRaw(req), isRaw(new Wrapper(req)));
class Base { a = 1; m() { return 1; } }
class Sub extends Base { b = 2; get g() { return 3; } }
const xs: Base[] = [new Base(), new Sub()];
for (const x of xs) console.log("a" in x, "b" in x, "g" in x, "m" in x, "z" in x, "toString" in x);
