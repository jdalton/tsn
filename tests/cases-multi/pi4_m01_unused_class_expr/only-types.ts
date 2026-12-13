// This module is brought in only via import type: it is not executed, and the class expressions inside it are not evaluated.
import type { Conn } from "./types.ts";

export const Wrapped = class extends WebSocket {};
export function show(c: Conn): string {
	return c.name;
}
