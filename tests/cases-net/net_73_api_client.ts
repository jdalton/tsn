// A wrapping API client: base address, default request headers, generic JSON reading, and turning non-2xx into exceptions.
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

interface Echo {
  method: string;
  url: string;
  headers: Record<string, string>;
  body: string;
}

class ApiError extends Error {
  status: number;
  body: string;
  constructor(status: number, statusText: string, body: string) {
    super("HTTP " + status + " " + statusText);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

class ApiClient {
  private readonly baseUrl: string;
  private readonly defaults: Record<string, string>;
  requests = 0;

  constructor(baseUrl: string, token: string) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    this.defaults = { Authorization: "Bearer " + token, Accept: "application/json", "X-Client": "tsn-test" };
  }

  private headers(extra: Record<string, string>): Record<string, string> {
    const out: Record<string, string> = {};
    for (const k of Object.keys(this.defaults)) out[k] = this.defaults[k];
    for (const k of Object.keys(extra)) out[k] = extra[k];
    return out;
  }

  private async check(res: Response): Promise<Response> {
    this.requests++;
    if (!res.ok) throw new ApiError(res.status, res.statusText, await res.text());
    return res;
  }

  async get(path: string): Promise<Response> {
    return this.check(await fetch(this.baseUrl + path, { headers: this.headers({}) }));
  }

  async post(path: string, payload: string): Promise<Response> {
    return this.check(await fetch(this.baseUrl + path, { method: "POST", headers: this.headers({ "Content-Type": "application/json" }), body: payload }));
  }

  async del(path: string): Promise<number> {
    const res = await this.check(await fetch(this.baseUrl + path, { method: "DELETE", headers: this.headers({}) }));
    await res.text();
    return res.status;
  }
}

async function main(): Promise<void> {
  const api = new ApiClient(base + "///", "tok-123");
  const e1 = (await (await api.get("/echo?list=1")).json()) as Echo;
  console.log(e1.method, e1.url, e1.headers["authorization"], e1.headers["accept"], e1.headers["x-client"]);
  const e2 = (await (await api.post("/echo", JSON.stringify({ title: "新建", done: false }))).json()) as Echo;
  console.log(e2.method, e2.headers["content-type"], e2.body);
  console.log(await api.del("/status/204"));
  for (const code of [404, 500]) {
    try {
      await api.get("/status/" + code + "?body=problem-" + code);
      console.log("no error?");
    } catch (e) {
      if (e instanceof ApiError) console.log(e.name, e.message, e.status, e.body);
      else console.log("unexpected", String(e));
    }
  }
  console.log("requests", api.requests);
}

main();
