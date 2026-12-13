// Only reached through `export type … from` (like hono's index.ts → client.ts): this module never runs, so its class never has
// instances. Its field types and initializers must not stop the program from compiling.
console.log("client.ts must not run");
export type Options = { base: string };
class Impl {
  // a type tsn cannot represent (an interface with methods from the DOM declarations)
  handler: ((ev: CloseEvent) => void) | undefined = undefined;
  fetch = async (url: string) => {
    const ws = new WebSocket(url);
    ws.onclose = (e: CloseEvent) => console.log(e.code);
    return 1;
  };
  constructor(public close: (ev: CloseEvent) => void) {}
}
export function make(): Impl { return new Impl(() => {}); }
