// v2: v1's lib/classes/https.ts on v2's internal/http.ts and internal/tls.ts (the same ports).
// Node's https client (https.Agent, https.request / https.get), ported from Node v24.21.0 lib/https.js
// (https://github.com/nodejs/node/tree/v24.21.0 — MIT license, Copyright Joyent, Inc. and other Node contributors).
// It sits on the ported HTTP client (lib/classes/http.ts: ClientRequest, http.Agent as `http_Agent`) and node:tls
// (lib/classes/tls.ts: tls.connect on rustls). https.Agent is the lib class `https_Agent` (@types declares `Agent` in
// both http and https).
//
// Porting rules as in lib/classes/http.ts; every rewrite is marked `// tsn:`. Not ported:
//   - tsn: https.Server / createServer;
//   - tsn: the env proxy tunnel (getTunnelConfigForProxiedHttps / establishTunnel: `proxyEnv`, NODE_USE_ENV_PROXY), as in
//     the http client;
//   - tsn: TLS session reuse: tls.ts has no sessions (no 'session' event, no `session` option), so the agent's session
//     cache stays empty (_getSession / _cacheSession / _evictSession are kept as written).
import { http_Agent, ClientRequest } from "./http.ts";
import type { ClientRequestArgs, AgentOptions, IncomingMessage as IncomingMessageT } from "./http.ts";
import { __connect } from "./tls.ts";
import type { ConnectionOptions } from "./tls.ts";
import type { Duplex } from "./streams.ts";
import type { Socket } from "./net.ts";
import type { Buffer } from "../buffer.ts";

function portNumber(port: number | string | null | undefined): number | undefined {
  if (port === null || port === undefined || port === "") return undefined;
  return typeof port === "number" ? port : Number(port);
}

// tsn: `String(x)` of the option values getName appends (a string, a Buffer, or an array of them: string concatenation)
function optText(v: unknown): string {
  return String(v);
}

export class https_Agent extends http_Agent {
  maxCachedSessions: number;
  _sessionCache: { map: Record<string, Buffer>; list: string[] };
  // tsn: `socket[kPerRequestCheckServerIdentity] = true`
  __perRequestSockets: Set<Socket> = new Set();

  constructor(options?: AgentOptions) {
    // tsn: `options = { __proto__: null, ...options }; options.defaultPort ??= 443; options.protocol ??= 'https:'` and
    //      then the http Agent constructor: http_Agent copies the options; the two defaults are applied to its copy
    super(options);
    if (this.options.defaultPort === undefined) this.options.defaultPort = 443;
    if (this.options.protocol === undefined) this.options.protocol = "https:";
    this.defaultPort = this.options.defaultPort || 80;
    this.protocol = this.options.protocol || "http:";

    this.maxCachedSessions = this.options.maxCachedSessions ?? 100;

    this._sessionCache = {
      map: {},
      list: [],
    };
  }

  __newOfSameClass(): http_Agent {
    return new https_Agent(undefined);
  }

  // tsn: the (port, host, options) argument forms are normalized by the caller: this is the options form
  createConnection(options0: ClientRequestArgs, cb: (err: Error | null, socket: Duplex) => void): Duplex | null | undefined {
    let options = options0;
    const reuseSession = options._agentKey &&
                         !options._perRequestCheckServerIdentity;
    if (reuseSession) {
      const session = this._getSession(options._agentKey as string);
      if (session) {
        // tsn: unreachable (the cache is never filled, see the header)
        options = options0;
      }
    }

    // tsn: no proxy config (getTunnelConfigForProxiedHttps is null): tls.connect(options)
    const co: ConnectionOptions = {
      host: options.host ?? undefined,
      port: portNumber(options.port),
      path: options.path ?? undefined,
      servername: options.servername,
      timeout: options.timeout,
      localAddress: options.localAddress,
      localPort: options.localPort,
      family: options.family,
      noDelay: options.noDelay,
      keepAlive: options.keepAlive,
      keepAliveInitialDelay: options.keepAliveInitialDelay,
      highWaterMark: options.highWaterMark,
      ca: options.ca,
      cert: options.cert,
      key: options.key,
      passphrase: options.passphrase,
      pfx: options.pfx,
      ciphers: options.ciphers,
      sigalgs: options.sigalgs,
      crl: options.crl,
      minVersion: options.minVersion,
      maxVersion: options.maxVersion,
      secureProtocol: options.secureProtocol,
      secureContext: options.secureContext as ConnectionOptions["secureContext"],
      rejectUnauthorized: options.rejectUnauthorized,
      checkServerIdentity: options.checkServerIdentity,
      ALPNProtocols: options.ALPNProtocols,
    };
    const socket = __connect(co);

    if (options._perRequestCheckServerIdentity)
      this.__perRequestSockets.add(socket);

    if (reuseSession) {
      // Cache new session for reuse / evict session on error: tsn: no 'session' event (see the header); the close
      // listener only drops the per-request mark
    }
    socket.once("close", (...a: unknown[]) => {
      this.__perRequestSockets.delete(socket);
    });

    return socket;
  }

  keepSocketAlive(socket: Socket): boolean {
    if (this.__perRequestSockets.has(socket))
      return false;

    return super.keepSocketAlive(socket);
  }

  getName(options0?: ClientRequestArgs): string {
    const options: ClientRequestArgs = options0 ?? {};
    let name = super.getName(options);

    name += ":";
    if (options.ca)
      name += optText(options.ca);

    name += ":";
    if (options.cert)
      name += optText(options.cert);

    // tsn: clientCertEngine is not a supported option (always absent)
    name += ":";

    name += ":";
    if (options.ciphers)
      name += options.ciphers;

    name += ":";
    if (options.key)
      name += optText(options.key);

    name += ":";
    if (options.pfx)
      name += optText(options.pfx); // tsn: getPfxAgentKey (tls.connect stops on pfx anyway)

    name += ":";
    if (options.rejectUnauthorized !== undefined)
      name += String(options.rejectUnauthorized);

    name += ":";
    if (options.servername && options.servername !== options.host)
      name += options.servername;

    name += ":";
    if (options.minVersion)
      name += options.minVersion;

    name += ":";
    if (options.maxVersion)
      name += options.maxVersion;

    name += ":";
    if (options.secureProtocol)
      name += options.secureProtocol;

    name += ":";
    if (options.crl)
      name += optText(options.crl);

    name += ":";
    if (options.honorCipherOrder !== undefined)
      name += String(options.honorCipherOrder);

    name += ":";
    if (options.ecdhCurve)
      name += options.ecdhCurve;

    // tsn: dhparam, secureOptions, sessionIdContext are not supported options (always absent)
    name += ":";

    name += ":";

    name += ":";

    name += ":";
    if (options.sigalgs)
      name += JSON.stringify(options.sigalgs);

    // tsn: privateKeyIdentifier, privateKeyEngine are not supported options (always absent)
    name += ":";

    name += ":";

    if (options._perRequestCheckServerIdentity)
      name += `:${options._perRequestCheckServerIdentity}`;

    return name;
  }

  _getSession(key: string): Buffer | undefined {
    return this._sessionCache.map[key];
  }

  _cacheSession(key: string, session: Buffer): void {
    // Cache is disabled
    if (this.maxCachedSessions === 0)
      return;

    // Fast case - update existing entry
    if (this._sessionCache.map[key]) {
      this._sessionCache.map[key] = session;
      return;
    }

    // Put new entry
    if (this._sessionCache.list.length >= this.maxCachedSessions) {
      const oldKey = this._sessionCache.list.shift() as string;
      delete this._sessionCache.map[oldKey];
    }

    this._sessionCache.list.push(key);
    this._sessionCache.map[key] = session;
  }

  _evictSession(key: string): void {
    const index = this._sessionCache.list.indexOf(key);
    if (index === -1)
      return;

    this._sessionCache.list.splice(index, 1);
    delete this._sessionCache.map[key];
  }
}

// tsn: getGlobalAgent(undefined, Agent) (no env proxy): the same options as http's global agent
export const globalAgent: https_Agent = new https_Agent({ keepAlive: true, scheduling: "lifo", timeout: 5000 });

let perRequestCheckServerIdentityIndex = 0;

function hasAgentCheckServerIdentity(options: ClientRequestArgs): boolean {
  let agent = options.agent;
  if (agent === false)
    return false;

  if (agent === null || agent === undefined) {
    if (typeof options.createConnection === "function")
      return false;
    agent = globalAgent;
  }

  // tsn: `agent?.options?.checkServerIdentity` (agent: true has no options)
  return typeof agent === "object" && agent.options.checkServerIdentity !== undefined;
}

// request(...args) after the arguments are normalized into one options object (the callers in lib/node/https.ts):
// tsn: `options.checkServerIdentity !== tls.checkServerIdentity` is not compared (a function's identity as a value):
//      passing tls.checkServerIdentity itself explicitly gets a per-request agent key (its own pooled sockets), which
//      only changes connection reuse
export function __request(options: ClientRequestArgs, cb?: (res: IncomingMessageT) => void): ClientRequest {
  if (options.checkServerIdentity !== undefined &&
      !hasAgentCheckServerIdentity(options)) {
    options._perRequestCheckServerIdentity =
      ++perRequestCheckServerIdentityIndex;
  }

  options._defaultAgent = globalAgent;

  return new ClientRequest(options, cb);
}

