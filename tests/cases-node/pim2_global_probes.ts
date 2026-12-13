// 库：esnext
// Environment probes of the openai SDK without the DOM library: `typeof window` on a name no declaration knows (behind @ts-ignore),
// `typeof fetch` and `fetch as any` on @types/node's global fetch (declared inside `declare global`). Both were read as non-existent
// C variables (v_window, v_fetch): invalid C.
const inBrowser = () =>
  // @ts-ignore
  typeof window !== "undefined" && typeof window.document !== "undefined";
console.log(inBrowser());
// @ts-ignore
console.log(typeof someUnknownGlobal);
function getDefaultFetch(): unknown {
  if (typeof fetch !== "undefined") {
    return fetch as any;
  }
  throw new Error("no fetch");
}
console.log(typeof fetch, typeof getDefaultFetch());
