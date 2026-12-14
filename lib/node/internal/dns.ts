// dns.lookup's core for node:dns and node:dns/promises (Node 24's lib/dns.js argument handling) on the getaddrinfo native
// (rt/tsn2_net.h, SOCK_STREAM hints as Node's cares_wrap). libuv runs getaddrinfo on its thread pool; here it runs
// synchronously and the result is delivered from an immediate.
import { invalidArgType, invalidArgValue, codedTypeError } from "./errors.ts";
import { isIP, dnsException } from "./net.ts";

declare function __tsn2_getaddrinfo(host: string, port: number, family: number): unknown[];
declare function __tsn2_unsupported(what: string): never;
declare function __tsn2_emit_warning_text(text: string): void;

export const ADDRCONFIG = 32, ALL = 16, V4MAPPED = 8;

// Shared by both DNS APIs, as in Node 24's lib/internal/dns/utils.js (errorCodes).
export const NODATA = "ENODATA", FORMERR = "EFORMERR", SERVFAIL = "ESERVFAIL", NOTFOUND = "ENOTFOUND", NOTIMP = "ENOTIMP";
export const REFUSED = "EREFUSED", BADQUERY = "EBADQUERY", BADNAME = "EBADNAME", BADFAMILY = "EBADFAMILY", BADRESP = "EBADRESP";
export const CONNREFUSED = "ECONNREFUSED", TIMEOUT = "ETIMEOUT", EOF = "EOF", FILE = "EFILE", NOMEM = "ENOMEM";
export const DESTRUCTION = "EDESTRUCTION", BADSTR = "EBADSTR", BADFLAGS = "EBADFLAGS", NONAME = "ENONAME", BADHINTS = "EBADHINTS";
export const NOTINITIALIZED = "ENOTINITIALIZED", LOADIPHLPAPI = "ELOADIPHLPAPI", ADDRGETNETWORKPARAMS = "EADDRGETNETWORKPARAMS";
export const CANCELLED = "ECANCELLED";

let defaultOrder = "verbatim";
export function getDefaultResultOrder(): string {
  return defaultOrder;
}
export function setDefaultResultOrder(order: unknown): void {
  if (order !== "ipv4first" && order !== "ipv6first" && order !== "verbatim") {
    throw invalidArgValue("dnsOrder", order, "must be one of: 'verbatim', 'ipv4first', 'ipv6first'");
  }
  defaultOrder = order;
}

function oneOf(value: unknown, name: string, allowed: unknown[]): void {
  if (allowed.indexOf(value) === -1) {
    const list = allowed.map((v) => (typeof v === "string" ? `'${v}'` : String(v))).join(", ");
    throw invalidArgValue(name, value, `must be one of: ${list}`);
  }
}

export type LookupResult = { address: string; family: number };
export type LookupRequest = { hostname: string; family: number; all: boolean; order: string; immediate: LookupResult[] | null };

let invalidHostnameWarned = false;

// the parsed arguments; `immediate` is the answer Node gives without a lookup (empty or IP hostname)
export function lookupArgs(hostname: unknown, options: unknown, isCallback: boolean): LookupRequest {
  let family = 0;
  let all = false;
  let order = defaultOrder;
  if (hostname) {
    if (typeof hostname !== "string") throw invalidArgType("hostname", "string", hostname);
  }
  if (typeof options === "number") {
    oneOf(options, "family", [0, 4, 6]);
    family = options;
  } else if (options !== undefined && typeof options !== "object" && !(isCallback && typeof options === "function")) {
    throw invalidArgType("options", "integer or an instance of Object", options);
  } else if (options !== undefined && options !== null && typeof options === "object") {
    const o = options as { hints?: unknown; family?: unknown; all?: unknown; verbatim?: unknown; order?: unknown };
    if (o.hints !== undefined && o.hints !== null) {
      if (typeof o.hints !== "number") throw invalidArgType("options.hints", "number", o.hints);
      const h = o.hints >>> 0;
      if ((h & ~(ADDRCONFIG | ALL | V4MAPPED)) !== 0) throw invalidArgValue("hints", o.hints);
      if (h !== 0) __tsn2_unsupported("dns.lookup hints");
    }
    if (o.family !== undefined && o.family !== null) {
      if (o.family === "IPv4") family = 4;
      else if (o.family === "IPv6") family = 6;
      else {
        oneOf(o.family, "options.family", [0, 4, 6]);
        family = o.family as number;
      }
    }
    if (o.all !== undefined && o.all !== null) {
      if (typeof o.all !== "boolean") throw invalidArgType("options.all", "boolean", o.all);
      all = o.all;
    }
    if (o.verbatim !== undefined && o.verbatim !== null) {
      if (typeof o.verbatim !== "boolean") throw invalidArgType("options.verbatim", "boolean", o.verbatim);
      order = o.verbatim ? "verbatim" : "ipv4first";
    }
    if (o.order !== undefined && o.order !== null) {
      oneOf(o.order, "options.order", ["ipv4first", "ipv6first", "verbatim"]);
      order = o.order as string;
    }
  }
  const req: LookupRequest = { hostname: (hostname || "") as string, family, all, order, immediate: null };
  if (!hostname) {
    if (!invalidHostnameWarned) {
      invalidHostnameWarned = true;
      __tsn2_emit_warning_text(`[DEP0118] DeprecationWarning: The provided hostname "${String(hostname)}" is not a valid hostname, and is supported in the dns module solely for compatibility.`);
    }
    req.immediate = [];
    return req;
  }
  const matched = isIP(hostname as string);
  if (matched) req.immediate = [{ address: hostname as string, family: matched }];
  return req;
}

// the addresses (Node's order rules), or the DNSException
export function runLookup(req: LookupRequest): LookupResult[] | Error {
  const list = __tsn2_getaddrinfo(req.hostname, 0, req.family);
  if (list.length === 1 && typeof list[0] === "number") return dnsException(list[0] as number, "getaddrinfo", req.hostname);
  const v4: LookupResult[] = [];
  const v6: LookupResult[] = [];
  const all: LookupResult[] = [];
  for (let i = 0; i + 1 < list.length; i += 2) {
    const fam = list[i + 1] === "IPv6" ? 6 : 4;
    if (req.family !== 0 && req.family !== fam) continue;
    const r = { address: list[i] as string, family: fam };
    all.push(r);
    (fam === 4 ? v4 : v6).push(r);
  }
  if (all.length === 0) return dnsException(-3008, "getaddrinfo", req.hostname);
  if (req.order === "ipv4first") return v4.concat(v6);
  if (req.order === "ipv6first") return v6.concat(v4);
  return all;
}
