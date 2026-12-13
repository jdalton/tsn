// node:https (v2 built-in module), client side: https.Agent, globalAgent, request and get (internal/https.ts: v1's port of
// Node v24.21.0 lib/https.js on the HTTP client and node:tls). https.Server / createServer are not supported yet.
import { https_Agent, globalAgent, __request } from "./internal/https.ts";
import { ClientRequest, IncomingMessage, urlToHttpOptions, http_Server as HttpServer } from "./internal/http.ts";
import type { ClientRequestArgs } from "./internal/http.ts";
import { URL } from "./url.ts";

declare function __tsn2_unsupported(what: string): never;

export { https_Agent as Agent, globalAgent };

// request(url[, options][, cb]) / request(options[, cb]): lib/https.js — a URL (string or URL object) becomes the options,
// a following options object is assigned over them
export function request(...args: unknown[]): ClientRequest {
  let options: ClientRequestArgs = {};
  let i = 0;
  if (typeof args[0] === "string") {
    options = urlToHttpOptions(new URL(args[0] as string));
    i = 1;
  } else if (args[0] instanceof URL) {
    options = urlToHttpOptions(args[0] as URL);
    i = 1;
  }
  if (args[i] && typeof args[i] !== "function") {
    Object.assign(options, args[i]);
    i++;
  }
  const cb = args[i];
  return __request(options, typeof cb === "function" ? (cb as (res: IncomingMessage) => void) : undefined);
}

// get(...): request(...) followed by req.end()
export function get(...args: unknown[]): ClientRequest {
  const req = request(...args);
  req.end();
  return req;
}

export class Server extends HttpServer {
  constructor(...args: unknown[]) {
    super();
    __tsn2_unsupported("https.Server");
  }
}
export function createServer(...args: unknown[]): Server {
  return __tsn2_unsupported("https.createServer");
}

export default { Agent: https_Agent, globalAgent, Server, createServer, get, request };
