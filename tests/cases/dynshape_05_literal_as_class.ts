// An object literal asserted to a class type (`{ headers } as HttpResponse`, the class has a constructor and methods) and stored into a dictionary of
// dynamic values: in JS it is the plain object; it must not be converted to an instance first (@google/genai models.ts `resp['sdkHttpResponse'] = …`).
class HttpResponse {
  headers?: Record<string, string>;
  responseInternal: string;
  constructor(raw: string) {
    this.responseInternal = raw;
  }
  text(): string {
    return this.responseInternal;
  }
}
const resp: Record<string, unknown> = { candidates: [] };
const chunkHeaders: Record<string, string> | undefined = JSON.parse('{"content-type":"text/event-stream"}');
resp['sdkHttpResponse'] = { headers: chunkHeaders } as HttpResponse;
console.log(JSON.stringify(resp), resp['sdkHttpResponse'] instanceof HttpResponse, new HttpResponse('x').text());
