// Loaded only through import() (like pi's api/*.ts behind *.lazy.ts): it imports node:process, which is then reached only lazily.
import { env } from "node:process";
export const who = (): string => (env.PIAI_DYN_PROC === undefined ? "unset" : "set");
