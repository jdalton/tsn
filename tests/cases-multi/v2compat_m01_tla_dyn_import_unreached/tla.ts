import { value as base } from "./plain.ts";
const extra = await Promise.resolve(35);
export const value = base + extra;
