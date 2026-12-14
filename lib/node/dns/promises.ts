// node:dns/promises (v2 built-in module): lookup as Node's (internal/dns.ts); the c-ares side says not supported.
import {
  lookupArgs, runLookup, getDefaultResultOrder, setDefaultResultOrder,
  NODATA, FORMERR, SERVFAIL, NOTFOUND, NOTIMP, REFUSED, BADQUERY, BADNAME, BADFAMILY, BADRESP,
  CONNREFUSED, TIMEOUT, EOF, FILE, NOMEM, DESTRUCTION, BADSTR, BADFLAGS, NONAME, BADHINTS,
  NOTINITIALIZED, LOADIPHLPAPI, ADDRGETNETWORKPARAMS, CANCELLED,
} from "../internal/dns.ts";
import type { LookupResult } from "../internal/dns.ts";

declare function __tsn2_unsupported(what: string): never;

export {
  getDefaultResultOrder, setDefaultResultOrder,
  NODATA, FORMERR, SERVFAIL, NOTFOUND, NOTIMP, REFUSED, BADQUERY, BADNAME, BADFAMILY, BADRESP,
  CONNREFUSED, TIMEOUT, EOF, FILE, NOMEM, DESTRUCTION, BADSTR, BADFLAGS, NONAME, BADHINTS,
  NOTINITIALIZED, LOADIPHLPAPI, ADDRGETNETWORKPARAMS, CANCELLED,
};

export function lookup(hostname: unknown, options?: unknown): Promise<unknown> {
  const req = lookupArgs(hostname, options, false);
  if (req.immediate !== null) {
    const im = req.immediate;
    if (req.all) return Promise.resolve(im);
    if (im.length === 0) return Promise.resolve({ address: null, family: req.family === 6 ? 6 : 4 });
    return Promise.resolve({ address: im[0].address, family: im[0].family });
  }
  return new Promise((resolve, reject) => {
    setImmediate(() => {
      const r = runLookup(req);
      if (r instanceof Error) reject(r);
      else if (req.all) resolve(r);
      else resolve({ address: (r as LookupResult[])[0].address, family: req.family || (r as LookupResult[])[0].family });
    });
  });
}

function no(name: string): (...args: unknown[]) => never {
  return (...args: unknown[]): never => __tsn2_unsupported("dns.promises." + name);
}
export const lookupService = no("lookupService");
export class Resolver {
  constructor(options?: unknown) {
    __tsn2_unsupported("dns.promises.Resolver");
  }
}
export const setServers = no("setServers"), getServers = no("getServers");
export const resolve = no("resolve"), resolve4 = no("resolve4"), resolve6 = no("resolve6"), resolveAny = no("resolveAny");
export const resolveCaa = no("resolveCaa"), resolveCname = no("resolveCname"), resolveMx = no("resolveMx");
export const resolveNaptr = no("resolveNaptr"), resolveNs = no("resolveNs"), resolvePtr = no("resolvePtr");
export const resolveSoa = no("resolveSoa"), resolveSrv = no("resolveSrv"), resolveTlsa = no("resolveTlsa");
export const resolveTxt = no("resolveTxt"), reverse = no("reverse");

export default {
  lookup, lookupService, Resolver, getDefaultResultOrder, setDefaultResultOrder, setServers,
  NODATA, FORMERR, SERVFAIL, NOTFOUND, NOTIMP, REFUSED, BADQUERY, BADNAME, BADFAMILY, BADRESP,
  CONNREFUSED, TIMEOUT, EOF, FILE, NOMEM, DESTRUCTION, BADSTR, BADFLAGS, NONAME, BADHINTS,
  NOTINITIALIZED, LOADIPHLPAPI, ADDRGETNETWORKPARAMS, CANCELLED,
  getServers, resolve, resolve4, resolve6, resolveAny, resolveCaa, resolveCname, resolveMx, resolveNaptr, resolveNs,
  resolvePtr, resolveSoa, resolveSrv, resolveTlsa, resolveTxt, reverse,
};
