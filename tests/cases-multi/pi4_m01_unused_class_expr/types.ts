import type { SockOptions } from "./sock.ts";

export interface Conn {
	opts: SockOptions;
	name: string;
}
