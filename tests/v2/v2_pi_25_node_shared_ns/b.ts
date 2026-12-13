import * as a from "./a.ts";
function peek(o: any, k: string): string {
  try {
    return typeof o[k];
  } catch (e) {
    return (e as Error).name + ": " + (e as Error).message;
  }
}
export const early = [peek(a, "one"), peek(a, "fn"), peek(a, "K"), peek(a, "nothing")].join(" | ");
export * as nested from "./a.ts";
