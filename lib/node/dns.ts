// node:dns (v2 built-in module): lookup as Node's (internal/dns.ts), the error codes and result-order settings. The c-ares
// side (resolve*, reverse, lookupService, Resolver, servers) is not in the v2 runtime yet: it says not supported.
import { invalidArgType } from "./internal/errors.ts";
import { lookupArgs, runLookup, getDefaultResultOrder, setDefaultResultOrder, ADDRCONFIG, ALL, V4MAPPED } from "./internal/dns.ts";
import type { LookupResult } from "./internal/dns.ts";
import * as promisesNs from "./dns/promises.ts";

declare function __tsn2_unsupported(what: string): never;

export { getDefaultResultOrder, setDefaultResultOrder, ADDRCONFIG, ALL, V4MAPPED };

type LookupCallback = (err: Error | null, address?: unknown, family?: number) => void;

export function lookup(hostname: unknown, options?: unknown, callback?: unknown): object {
  let cb = callback;
  let opts = options;
  if (typeof options === "function") {
    cb = options;
    opts = undefined;
  }
  if (typeof cb !== "function") throw invalidArgType("callback", "function", cb);
  const req = lookupArgs(hostname, opts, true);
  const f = cb as LookupCallback;
  if (req.immediate !== null) {
    const im = req.immediate;
    if (req.all) process.nextTick(f, null, im);
    else if (im.length === 0) process.nextTick(f, null, null, req.family === 6 ? 6 : 4);
    else process.nextTick(f, null, im[0].address, im[0].family);
    return {};
  }
  setImmediate(() => {
    const r = runLookup(req);
    if (r instanceof Error) f(r);
    else if (req.all) f(null, r);
    else f(null, (r as LookupResult[])[0].address, req.family || (r as LookupResult[])[0].family);
  });
  return { hostname: req.hostname, family: req.family };
}

function no(name: string): (...args: unknown[]) => never {
  return (...args: unknown[]): never => __tsn2_unsupported("dns." + name);
}
export const lookupService = no("lookupService");
export class Resolver {
  constructor(options?: unknown) {
    __tsn2_unsupported("dns.Resolver");
  }
}
export const setServers = no("setServers");
export const NODATA = "ENODATA", FORMERR = "EFORMERR", SERVFAIL = "ESERVFAIL", NOTFOUND = "ENOTFOUND", NOTIMP = "ENOTIMP";
export const REFUSED = "EREFUSED", BADQUERY = "EBADQUERY", BADNAME = "EBADNAME", BADFAMILY = "EBADFAMILY", BADRESP = "EBADRESP";
export const CONNREFUSED = "ECONNREFUSED", TIMEOUT = "ETIMEOUT", EOF = "EOF", FILE = "EFILE", NOMEM = "ENOMEM";
export const DESTRUCTION = "EDESTRUCTION", BADSTR = "EBADSTR", BADFLAGS = "EBADFLAGS", NONAME = "ENONAME", BADHINTS = "EBADHINTS";
export const NOTINITIALIZED = "ENOTINITIALIZED", LOADIPHLPAPI = "ELOADIPHLPAPI", ADDRGETNETWORKPARAMS = "EADDRGETNETWORKPARAMS";
export const CANCELLED = "ECANCELLED";
export const getServers = no("getServers");
export const resolve = no("resolve"), resolve4 = no("resolve4"), resolve6 = no("resolve6"), resolveAny = no("resolveAny");
export const resolveCaa = no("resolveCaa"), resolveCname = no("resolveCname"), resolveMx = no("resolveMx");
export const resolveNaptr = no("resolveNaptr"), resolveNs = no("resolveNs"), resolvePtr = no("resolvePtr");
export const resolveSoa = no("resolveSoa"), resolveSrv = no("resolveSrv"), resolveTlsa = no("resolveTlsa");
export const resolveTxt = no("resolveTxt"), reverse = no("reverse");
export const promises = promisesNs;

export default {
  lookup, lookupService, Resolver, getDefaultResultOrder, setDefaultResultOrder, setServers, ADDRCONFIG, ALL, V4MAPPED, NODATA,
  FORMERR, SERVFAIL, NOTFOUND, NOTIMP, REFUSED, BADQUERY, BADNAME, BADFAMILY, BADRESP, CONNREFUSED, TIMEOUT, EOF, FILE, NOMEM,
  DESTRUCTION, BADSTR, BADFLAGS, NONAME, BADHINTS, NOTINITIALIZED, LOADIPHLPAPI, ADDRGETNETWORKPARAMS, CANCELLED, getServers,
  resolve, resolve4, resolve6, resolveAny, resolveCaa, resolveCname, resolveMx, resolveNaptr, resolveNs, resolvePtr, resolveSoa,
  resolveSrv, resolveTlsa, resolveTxt, reverse, promises: promisesNs,
};
