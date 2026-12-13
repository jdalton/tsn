// ws 8.21.0 client (third approach, lib/npm/_src/ws) against a hand-written WebSocket server on node:net: the opening
// handshake, text / binary / fragmented / 16- and 64-bit-length frames, ping/pong (auto-pong), both closing handshakes,
// handshake failures (non-101 response, bad Sec-WebSocket-Accept), a protocol error from the server, and argument errors.
import WebSocket from 'ws';
import * as net from 'net';
import { createHash } from 'crypto';

const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

function frame(opcode: number, payload: Buffer, fin: boolean = true, rsv1: boolean = false): Buffer {
  const len = payload.length;
  let head: Buffer;
  if (len < 126) {
    head = Buffer.alloc(2);
    head[1] = len;
  } else if (len < 65536) {
    head = Buffer.alloc(4);
    head[1] = 126;
    head.writeUInt16BE(len, 2);
  } else {
    head = Buffer.alloc(10);
    head[1] = 127;
    head.writeUInt32BE(0, 2);
    head.writeUInt32BE(len, 6);
  }
  head[0] = (fin ? 0x80 : 0) | (rsv1 ? 0x40 : 0) | opcode;
  return Buffer.concat([head, payload]);
}

interface Frame { opcode: number; fin: boolean; masked: boolean; payload: Buffer }

// One server connection: the handshake, then frames from the client handed to `onFrame`.
class Conn {
  sock: net.Socket;
  buf: Buffer = Buffer.alloc(0);
  upgraded: boolean = false;
  path: string = '';
  headers: Map<string, string> = new Map();
  onRequest: (c: Conn) => void = (c: Conn) => {};
  onFrame: (c: Conn, f: Frame) => void = (c: Conn, f: Frame) => {};

  constructor(sock: net.Socket) {
    this.sock = sock;
    sock.on('data', (d: Buffer) => this.feed(d));
    sock.on('error', (e: Error) => console.log('server socket error', e.message));
  }

  feed(d: Buffer): void {
    this.buf = Buffer.concat([this.buf, d]);
    if (!this.upgraded) {
      const end = this.buf.indexOf('\r\n\r\n');
      if (end < 0) return;
      const lines = this.buf.subarray(0, end).toString().split('\r\n');
      this.buf = this.buf.subarray(end + 4);
      this.path = lines[0];
      for (const l of lines.slice(1)) {
        const i = l.indexOf(':');
        this.headers.set(l.slice(0, i).toLowerCase(), l.slice(i + 1).trim());
      }
      this.upgraded = true;
      this.onRequest(this);
    }
    for (;;) {
      if (this.buf.length < 2) return;
      const b0 = this.buf[0];
      const b1 = this.buf[1];
      let len = b1 & 0x7f;
      let off = 2;
      if (len === 126) {
        if (this.buf.length < 4) return;
        len = this.buf.readUInt16BE(2);
        off = 4;
      } else if (len === 127) {
        if (this.buf.length < 10) return;
        len = this.buf.readUInt32BE(6);
        off = 10;
      }
      const masked = (b1 & 0x80) !== 0;
      const need = off + (masked ? 4 : 0) + len;
      if (this.buf.length < need) return;
      const payload = Buffer.from(this.buf.subarray(off + (masked ? 4 : 0), need));
      if (masked) {
        const key = this.buf.subarray(off, off + 4);
        for (let i = 0; i < payload.length; i++) payload[i] ^= key[i & 3];
      }
      this.buf = this.buf.subarray(need);
      this.onFrame(this, { opcode: b0 & 0x0f, fin: (b0 & 0x80) !== 0, masked, payload });
    }
  }

  accept(extra: string = ''): void {
    const key = this.headers.get('sec-websocket-key') as string;
    const digest = createHash('sha1').update(key + GUID).digest('base64');
    this.sock.write(
      'HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n' +
        `Sec-WebSocket-Accept: ${digest}\r\n${extra}\r\n`
    );
  }

  send(opcode: number, payload: Buffer, fin: boolean = true, rsv1: boolean = false): void {
    this.sock.write(frame(opcode, payload, fin, rsv1));
  }
}

function closePayload(code: number, reason: string): Buffer {
  const b = Buffer.alloc(2 + Buffer.byteLength(reason));
  b.writeUInt16BE(code, 0);
  b.write(reason, 2);
  return b;
}

function describe(data: unknown, isBinary: boolean): string {
  if (Buffer.isBuffer(data)) {
    const b = data as Buffer;
    const s = b.length > 16 ? `${b.length} bytes, last ${b[b.length - 1]}` : isBinary ? `[${Array.from(b).join(',')}]` : JSON.stringify(b.toString());
    return `Buffer ${s} binary=${isBinary}`;
  }
  if (data instanceof ArrayBuffer) return `ArrayBuffer ${data.byteLength} [${Array.from(new Uint8Array(data)).join(',')}] binary=${isBinary}`;
  return `other binary=${isBinary}`;
}

let scenario = '';
const server = net.createServer((sock: net.Socket) => {
  const c = new Conn(sock);
  c.onRequest = (c: Conn) => {
    console.log('server request', c.path);
    if (scenario === 'main') {
      const names = Array.from(c.headers.keys()).sort();
      for (const n of names) {
        const v = n === 'sec-websocket-key' ? `<${(c.headers.get(n) as string).length} chars>` : n === 'host' ? '<host>' : c.headers.get(n);
        console.log(`  ${n}: ${v}`);
      }
      c.accept();
    } else if (scenario === 'status400') {
      c.sock.end('HTTP/1.1 400 Bad Request\r\nContent-Length: 3\r\nConnection: close\r\n\r\nbad');
    } else if (scenario === 'badaccept') {
      c.sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: nope\r\n\r\n');
    } else if (scenario === 'serverclose') {
      c.accept();
      c.send(1, Buffer.from('bye soon'));
      c.send(8, closePayload(1001, 'going away'));
    } else if (scenario === 'rsv1') {
      c.accept();
      c.send(1, Buffer.from('x'), true, true);
    } else if (scenario === 'subproto') {
      c.accept('Sec-WebSocket-Protocol: chat\r\n');
    }
  };
  c.onFrame = (c: Conn, f: Frame) => {
    const p = f.opcode === 8 ? `code ${f.payload.length >= 2 ? f.payload.readUInt16BE(0) : 'none'} reason ${JSON.stringify(f.payload.subarray(2).toString())}` : f.payload.length > 16 ? `${f.payload.length} bytes` : JSON.stringify(f.payload.toString('hex'));
    console.log(`server frame op=${f.opcode} fin=${f.fin} masked=${f.masked} ${p}`);
    if (f.opcode === 1 || f.opcode === 2) {
      const text = f.payload.toString();
      if (text === 'big') {
        c.send(2, Buffer.alloc(200, 7));
        c.send(2, Buffer.alloc(70000, 9));
      } else if (text === 'frag') {
        c.send(1, Buffer.from('hel'), false);
        c.send(9, Buffer.from('mid'));
        c.send(0, Buffer.from('lo'), false);
        c.send(0, Buffer.from(' world'), true);
      } else if (text === 'ping me') {
        c.send(9, Buffer.from('p1'));
      } else {
        c.send(f.opcode, f.payload);
      }
    } else if (f.opcode === 9) {
      c.send(10, f.payload);
    } else if (f.opcode === 10 && f.payload.toString() === 'p1') {
      c.send(1, Buffer.from('got pong ' + f.payload.toString()));
    } else if (f.opcode === 8) {
      c.send(8, f.payload);
      c.sock.end();
    }
  };
});

function connect(name: string, path: string, protocols: string[], next: () => void): WebSocket {
  scenario = name;
  const port = (server.address() as net.AddressInfo).port;
  const ws = new WebSocket(`ws://127.0.0.1:${port}${path}`, protocols, { perMessageDeflate: false, headers: { 'X-Test': name } });
  console.log(`[${name}] readyState`, ws.readyState, 'url', ws.url.replace(String(port), 'PORT'));
  ws.on('upgrade', (res) => console.log(`[${name}] upgrade`, res.statusCode, res.headers.upgrade));
  ws.on('open', () => console.log(`[${name}] open readyState`, ws.readyState, 'protocol', JSON.stringify(ws.protocol), 'extensions', JSON.stringify(ws.extensions)));
  ws.on('error', (err: Error) => {
    const code = (err as Error & { code?: string }).code;
    console.log(`[${name}] error ${err.constructor.name}: ${err.message}${code ? ' ' + code : ''}`);
  });
  ws.on('close', (code: number, reason: Buffer) => {
    console.log(`[${name}] close`, code, JSON.stringify(reason.toString()), 'readyState', ws.readyState);
    next();
  });
  return ws;
}

function runMain(next: () => void): void {
  const ws = connect('main', '/chat?room=1', [], next);
  const steps: (() => void)[] = [
    () => ws.send('hello'),
    () => ws.send(Buffer.from([1, 2, 3])),
    () => ws.send(new Uint8Array([4, 5])),
    () => ws.send('big'),
    () => {},
    () => ws.send('frag'),
    () => ws.send('ping me'),
    () => ws.ping('cp'),
    () => {
      ws.binaryType = 'arraybuffer';
      ws.send(Buffer.from([8, 9]));
    },
    () => {
      ws.send('cb', (err) => console.log('send cb', err ? err.message : String(err)));
    },
    () => {
      console.log('bufferedAmount', ws.bufferedAmount);
      ws.close(1000, 'bye');
      console.log('after close() readyState', ws.readyState);
      ws.send('late', (err) => console.log('late send cb', err ? err.message : String(err)));
    }
  ];
  let i = 0;
  const step = () => {
    if (i < steps.length) steps[i++]();
  };
  ws.on('open', step);
  ws.on('message', (data, isBinary) => {
    console.log('client message', describe(data, isBinary));
    step();
  });
  ws.on('ping', (data: Buffer) => console.log('client ping', JSON.stringify(data.toString())));
  ws.on('pong', (data: Buffer) => {
    console.log('client pong', JSON.stringify(data.toString()));
    step();
  });
}

function runErrors(): void {
  try {
    new WebSocket('ftp://example.com');
  } catch (e) {
    console.log('ctor', (e as Error).constructor.name, (e as Error).message);
  }
  try {
    new WebSocket('ws://example.com/#frag');
  } catch (e) {
    console.log('ctor', (e as Error).constructor.name, (e as Error).message);
  }
  try {
    new WebSocket('ws://example.com', ['a', 'a']);
  } catch (e) {
    console.log('ctor', (e as Error).constructor.name, (e as Error).message);
  }
  try {
    new WebSocket('not a url');
  } catch (e) {
    console.log('ctor', (e as Error).constructor.name, (e as Error).message);
  }
  console.log('constants', WebSocket.CONNECTING, WebSocket.OPEN, WebSocket.CLOSING, WebSocket.CLOSED);
}

runErrors();
server.listen(0, '127.0.0.1', () => {
  const chain: ((next: () => void) => void)[] = [
    (next) => runMain(next),
    (next) => {
      const ws = connect('status400', '/', [], next);
      try {
        ws.send('too early');
      } catch (e) {
        console.log('send while connecting:', (e as Error).message);
      }
    },
    (next) => {
      const ws = connect('unexpected', '/', [], next);
      scenario = 'status400';
      ws.on('unexpected-response', (req, res) => {
        console.log('[unexpected] unexpected-response', res.statusCode, res.statusMessage);
        req.destroy();
        ws.terminate();
      });
    },
    (next) => { connect('badaccept', '/', [], next); },
    (next) => { connect('serverclose', '/', [], next).on('message', (d, b) => console.log('client message', describe(d, b))); },
    (next) => { connect('rsv1', '/', [], next); },
    (next) => {
      const ws = connect('subproto', '/', ['chat', 'superchat'], next);
      ws.on('open', () => ws.close());
    },
    (next) => {
      server.close(() => console.log('server closed'));
      next();
    }
  ];
  let k = 0;
  const next = () => {
    if (k < chain.length) {
      const f = chain[k++];
      setTimeout(() => f(next), 0);
    }
  };
  next();
});
