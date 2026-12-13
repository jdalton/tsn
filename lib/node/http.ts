// node:http — server and client (internal/http.ts: v1's port of Node v24.21.0's _http_*.js; parsing by llhttp through
// rt/tsn2_http.h). This file has lib/http.js: the module functions and Node's argument forms of request / get.
import {
  IncomingMessage, OutgoingMessage, ServerResponse, http_Server, http_Agent, STATUS_CODES, ClientRequest, globalAgent,
  validateHeaderName as vName, validateHeaderValue as vValue, urlToHttpOptions, mergeRequestOptions,
} from "./internal/http.ts";
import type { ClientRequestArgs } from "./internal/http.ts";
import { URL } from "./url.ts";

declare function __tsn2_unsupported(what: string): never;

export { IncomingMessage, OutgoingMessage, ServerResponse, ClientRequest, STATUS_CODES, globalAgent };
export { http_Server as Server, http_Agent as Agent };
export type { IncomingHttpHeaders, OutgoingHttpHeaders, ClientRequestArgs } from "./internal/http.ts";

// createServer([options][, requestListener])
export function createServer(options?: unknown, requestListener?: (req: IncomingMessage, res: ServerResponse) => void): http_Server {
  return new http_Server(options, requestListener);
}

// http.METHODS (lib/_http_common.js methods: llhttp's method names, sorted)
export const METHODS: string[] = [
  "ACL", "BIND", "CHECKOUT", "CONNECT", "COPY", "DELETE", "GET", "HEAD", "LINK", "LOCK", "M-SEARCH", "MERGE", "MKACTIVITY",
  "MKCALENDAR", "MKCOL", "MOVE", "NOTIFY", "OPTIONS", "PATCH", "POST", "PROPFIND", "PROPPATCH", "PURGE", "PUT", "QUERY",
  "REBIND", "REPORT", "SEARCH", "SOURCE", "SUBSCRIBE", "TRACE", "UNBIND", "UNLINK", "UNLOCK", "UNSUBSCRIBE",
];

export const maxHeaderSize: number = 16384;

export function validateHeaderName(name: string, label?: string): void {
  vName(name, label);
}
export function validateHeaderValue(name: string, value: unknown): void {
  vValue(name, value as string | number | undefined, false);
}
export function setMaxIdleHTTPParsers(max: number): void {
  if (typeof max !== "number" || !(max >= 1)) __tsn2_unsupported("http.setMaxIdleHTTPParsers validation");
  // each connection gets its own parser here (no parser free list): nothing to size
}

// ClientRequest(input[, options][, cb]): lib/_http_client.js's argument handling
function clientArgs(input: unknown, options: unknown, cb: unknown): [ClientRequestArgs, ((res: IncomingMessage) => void) | undefined] {
  let inp: ClientRequestArgs | null;
  let opts = options;
  let callback = cb;
  if (typeof input === "string") {
    inp = urlToHttpOptions(new URL(input));
  } else if (input instanceof URL) {
    inp = urlToHttpOptions(input);
  } else {
    callback = opts;
    opts = input;
    inp = null;
  }
  if (typeof opts === "function") {
    return [inp ?? {}, opts as (res: IncomingMessage) => void];
  }
  return [mergeRequestOptions(inp, opts as ClientRequestArgs | null | undefined), typeof callback === "function" ? (callback as (res: IncomingMessage) => void) : undefined];
}

// request(url[, options][, callback]) / request(options[, callback])
export function request(input: unknown, options?: unknown, cb?: unknown): ClientRequest {
  const [o, callback] = clientArgs(input, options, cb);
  return new ClientRequest(o, callback);
}

// get(...): request(...) followed by req.end()
export function get(input: unknown, options?: unknown, cb?: unknown): ClientRequest {
  const req = request(input, options, cb);
  req.end();
  return req;
}

export default {
  Agent: http_Agent, ClientRequest, IncomingMessage, METHODS, OutgoingMessage, STATUS_CODES, Server: http_Server, ServerResponse,
  createServer, get, globalAgent, maxHeaderSize, request, setMaxIdleHTTPParsers, validateHeaderName, validateHeaderValue,
};
