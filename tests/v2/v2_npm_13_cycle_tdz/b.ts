import { LIMIT, Box, counter } from "./main.ts";
import * as m from "./main.ts";
function attempt(f: () => unknown): string {
  try {
    return "ok " + String(f());
  } catch (e) {
    return (e as Error).name + ": " + (e as Error).message;
  }
}
export const early = attempt(() => LIMIT);
export const viaNs = attempt(() => m.counter);
export const viaObj = attempt(() => (m as any)["Box"]);
export function run(): string {
  return [LIMIT, counter, m.twice, new Box().v, attempt(() => typeof Box)].join(" ");
}
