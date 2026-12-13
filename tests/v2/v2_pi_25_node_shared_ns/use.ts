import * as me from "./use.ts";
import * as b from "./b.ts";
import * as p from "node:path";
export const self = () => me as object;
export const other = () => b as object;
export const pathNs = () => p as object;
export const load = (s: string): Promise<any> => (s === "late" ? import("./late.ts") : import(s));
export const loadBad = () => import("./bad.ts");
