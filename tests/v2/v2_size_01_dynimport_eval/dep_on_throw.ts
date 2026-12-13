import { never } from "./throw_err.ts";
(globalThis as any).__evlog.push("dep_on_throw");
export const x = never;
