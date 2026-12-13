import { v, peek, bump } from "./c.ts";
export const early = "early " + String(v);
export const earlyCall = peek() + " bump " + String(bump());
