import type { Conn } from "./types.ts";
import type { show } from "./only-types.ts";
import { describe } from "./sock.ts";

const c: Conn = { opts: { url: "ws://localhost:1", retries: 3 }, name: "a" };
const f: typeof show | undefined = undefined;
console.log(describe(c.opts), c.name, f === undefined);
