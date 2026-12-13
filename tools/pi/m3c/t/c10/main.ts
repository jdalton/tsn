// `'cause' in err` on an Error: true only when a cause was given (openai client.ts: `'cause' in response ? String(response.cause) : ''`).
class MyErr extends Error {}
function describe(e: Error): string {
  return String(e) + ("cause" in e ? " / " + String(e.cause) : "");
}
console.log(describe(new Error("plain")));
console.log(describe(new TypeError("fetch failed", { cause: new Error("timed out") })));
console.log(describe(new MyErr("mine")));
const m = new MyErr("later");
Object.defineProperty(m, "cause", { value: "why", writable: true, configurable: true });
console.log(describe(m));
const errs: (Error | MyErr)[] = [new Error("a", { cause: 1 }), new MyErr("b")];
for (const e of errs) console.log("cause" in e, "message" in e, "nope" in e);
