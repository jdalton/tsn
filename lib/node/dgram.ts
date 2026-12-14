// node:dgram (v2 built-in module): UDP sockets. The runtime has no datagram natives yet, so a socket is not here: the
// class and the factory are, so that a program which only loads the module (a barrel import, `import * as dgram from
// "node:dgram"`, or a named import) compiles and runs, and one that opens a socket says not supported.
declare function __tsn2_unsupported(what: string): never;

export class Socket {
  constructor(...args: unknown[]) {
    __tsn2_unsupported("dgram.Socket");
  }
}

export function createSocket(...args: unknown[]): never {
  __tsn2_unsupported("dgram.createSocket");
}

export default { Socket: Socket, createSocket: createSocket };
