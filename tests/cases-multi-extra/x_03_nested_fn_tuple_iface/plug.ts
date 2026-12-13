// Interfaces with methods: implemented both by classes and by object literals.
export interface Ctx { input: string; log: string[] }
export interface Plug { name: string; weight?: number; apply(ctx: Ctx): string; }
export class Upper implements Plug {
  name = "upper";
  weight = 2;
  apply(ctx: Ctx): string { ctx.input = ctx.input.toUpperCase(); return "U"; }
}
export function mk(tag: string, n: number): Plug {
  let calls = 0;
  const seen: string[] = [];
  return { name: tag, apply(ctx: Ctx): string { calls += n; seen.push(ctx.input); ctx.log.push(tag + calls); return tag + ":" + seen.length; } };
}
function plain(ctx: Ctx): string { ctx.input += "!"; return "P"; }
export const fixed: Plug = { name: "fixed", weight: 7, apply: plain };
export default { name: "arrow", apply: (ctx: Ctx) => ctx.input.length + "" } as Plug;
