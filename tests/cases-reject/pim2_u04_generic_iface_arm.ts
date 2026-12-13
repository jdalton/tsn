// 期望运行时报错：TsnUnsupportedError
// 编译环境：TSN_STRICT_UNSUPPORTED=0
// 退出码：1
// A call through an interface (`.post(...)`) whose dispatcher sees an unrelated class with a same-named generic method that is not
// erased (the openai SDK's `OpenAI.post<Req, Rsp>` in pi's cli.ts closure): the real implementations dispatch as usual; only an
// object of the generic method's class reaching that call stops with TsnUnsupportedError (it used to refuse the whole program).
interface Poster {
  post(path: string): string;
}
class Http implements Poster {
  post(path: string): string {
    return "http " + path;
  }
}
class Mock implements Poster {
  post(path: string): string {
    return "mock " + path;
  }
}
class Client {
  base = "/v1";
  post<T>(path: string): T {
    return (this.base + path) as unknown as T;
  }
}
function send(p: Poster, path: string): string {
  return p.post(path);
}
console.log(send(new Http(), "/a"));
console.log(send(new Mock(), "/b"));
const c = new Client();
console.log(c.post<string>("/direct"));
console.log(send(c as unknown as Poster, "/c"));
console.log("not reached");
