// Test errors thrown by the url module: kind, message, string form, and code.
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";

function attempt(label: string, f: () => string): void {
  try {
    console.log(label, "->", f());
  } catch (e) {
    const code = (e as NodeJS.ErrnoException).code;
    if (e instanceof TypeError) console.log(label, "TypeError", e.message, "|", String(e), "|", code);
    else if (e instanceof URIError) console.log(label, "URIError", e.message, "|", String(e), "|", code === undefined);
    else console.log(label, "别的");
  }
}

attempt("正常", () => fileURLToPath("file:///var/log/app.log"));
attempt("不是 file", () => fileURLToPath("https://example.com/x"));
attempt("带主机", () => fileURLToPath("file://server/share/x"));
attempt("转义的斜杠", () => fileURLToPath("file:///a%2Fb"));
attempt("转义的斜杠小写", () => fileURLToPath("file:///a%2fb"));
attempt("坏的转义", () => fileURLToPath("file:///a%zzb"));
attempt("坏的 UTF-8", () => fileURLToPath("file:///a%E4b"));
attempt("不是地址", () => fileURLToPath("just text"));
attempt("URL 对象不是 file", () => fileURLToPath(new URL("http://x/y")));
attempt("new URL", () => new URL("::").href);
attempt("set href", () => {
  const u = new URL("http://example.com/");
  u.href = "bad";
  return u.href;
});
attempt("元组", () => {
  const pairs: string[][] = [["a"]];
  return new URLSearchParams(pairs).toString();
});
console.log(existsSync("/definitely/not/here"));
