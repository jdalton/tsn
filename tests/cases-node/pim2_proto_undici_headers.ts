// 库：esnext
// Without the DOM library (pi's tsconfig: ES lib + @types/node), Headers comes from undici-types, which declares its methods as
// function-typed readonly properties (`readonly get: (name: string) => string | null`). The openai SDK's
// internal/auth/x509-workload-identity-auth.ts captures them off the prototype: `Headers.prototype.get.call(headers, name)`.
const headerValue = (headers: Headers, name: string): string | null =>
  Headers.prototype.get.call(headers, name);
function names(headers: Headers): string[] {
  const out: string[] = [];
  for (const name of Headers.prototype.keys.call(headers)) out.push(name);
  return out;
}
const h = new Headers({ "Content-Type": "text/plain", "X-A": "1" });
console.log(headerValue(h, "content-type"), headerValue(h, "x"), names(h).join(","));
