// node:domain (v2 built-in module; deprecated in Node, lib/domain.js). The module loads with Node's exports — libraries
// require it lazily or inside a try (asap's requestFlush when process.domain is set, which it never is here) — and
// `active` is null as long as no domain was entered. Creating a domain is not there yet: it says not supported.
import { EventEmitter } from "./events.ts";

declare function __tsn2_unsupported(what: string): never;

export const _stack: unknown[] = [];
export class Domain extends EventEmitter {
  constructor() {
    super();
    __tsn2_unsupported("domain.Domain");
  }
}
export function createDomain(): Domain {
  __tsn2_unsupported("domain.create");
}
export const create = createDomain;
export let active: Domain | null = null;
