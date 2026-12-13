// node:net — Socket / Server (internal/net.ts, ported from Node v24.21.0 lib/net.js through v1) and the module functions.
import {
  Server, Socket, isIP, isIPv4, isIPv6, normalizeArgs,
  getDefaultAutoSelectFamily, setDefaultAutoSelectFamily,
  getDefaultAutoSelectFamilyAttemptTimeout, setDefaultAutoSelectFamilyAttemptTimeout,
} from "./internal/net.ts";
import type { NetConnectOptions } from "./internal/net.ts";
import { BlockList, SocketAddress } from "./internal/blocklist.ts";

export { Server, Socket, BlockList, SocketAddress, isIP, isIPv4, isIPv6 };
export { getDefaultAutoSelectFamily, setDefaultAutoSelectFamily, getDefaultAutoSelectFamilyAttemptTimeout, setDefaultAutoSelectFamilyAttemptTimeout };
export const Stream = Socket; // legacy alias (net.Stream === net.Socket)

// createServer([options][, connectionListener])
export function createServer(options?: unknown, connectionListener?: (socket: Socket) => void): Server {
  return new Server(options, connectionListener);
}

// connect(...args): lib/net.js
export function connect(...args: unknown[]): Socket {
  const normalized = normalizeArgs(args);
  const options = normalized[0] as NetConnectOptions & { timeout?: number };
  const socket = new Socket(options);
  if (options.timeout) {
    socket.setTimeout(options.timeout);
  }
  return normalized[1] === null ? socket.connect(options) : socket.connect(options, normalized[1]);
}
export const createConnection = connect;

export default {
  Server, Socket, Stream, BlockList, SocketAddress, createServer, connect, createConnection, isIP, isIPv4, isIPv6,
  getDefaultAutoSelectFamily, setDefaultAutoSelectFamily, getDefaultAutoSelectFamilyAttemptTimeout, setDefaultAutoSelectFamilyAttemptTimeout,
};
