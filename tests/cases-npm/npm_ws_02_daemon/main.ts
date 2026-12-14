// WebSocketLike with overloaded `on`, options typed `import("ws").ClientOptions` and spread from an optional proxy
// options object, WebSocket.OPEN / CLOSED checks, JSON text messages, the 101 response headers on 'upgrade', a refused
// handshake read through 'unexpected-response', and reconnecting after the server closes.
import WebSocket from 'ws';
import type { ClientRequest, IncomingMessage } from 'http';
import * as net from 'net';
import { createHash } from 'crypto';

type WebSocketOptions = import('ws').ClientOptions;

export interface WebSocketLike {
  readyState: number;
  send(data: string): void;
  close(code?: number, reason?: string): void;
  terminate(): void;
  on(event: 'open', listener: () => void): unknown;
  on(event: 'message', listener: (data: Buffer) => void): unknown;
  on(event: 'close', listener: (code: number, reasonBuffer: Buffer) => void): unknown;
  on(event: 'error', listener: (err: Error) => void): unknown;
  on(event: 'unexpected-response', listener: (request: ClientRequest, response: IncomingMessage) => void): unknown;
  on(event: 'upgrade', listener: (response: IncomingMessage) => void): unknown;
}

function parseServerCapabilitiesHeader(value: string | string[] | undefined): string[] {
  const raw = Array.isArray(value) ? value.join(' ') : value ?? '';
  return [...new Set(raw.split(/[\s,]+/).map((token) => token.trim()).filter(Boolean))];
}

function buildWebSocketOptions(wsUrl: string, env: Record<string, string | undefined>): WebSocketOptions | undefined {
  if (!env.HTTPS_PROXY) return undefined;
  return { handshakeTimeout: 5000 };
}

// ---- a minimal server: handshake, then text frames in / out ----
const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
let attempt = 0;

function frame(opcode: number, payload: Buffer): Buffer {
  const head = Buffer.alloc(2);
  head[0] = 0x80 | opcode;
  head[1] = payload.length;
  return Buffer.concat([head, payload]);
}

const server = net.createServer((sock: net.Socket) => {
  attempt++;
  const n = attempt;
  let buf = Buffer.alloc(0);
  let open = false;
  sock.on('data', (d: Buffer) => {
    buf = Buffer.concat([buf, d]);
    if (!open) {
      const end = buf.indexOf('\r\n\r\n');
      if (end < 0) return;
      const head = buf.subarray(0, end).toString();
      buf = buf.subarray(end + 4);
      const auth = /\r\nAuthorization: ([^\r]*)/i.exec(head);
      console.log(`server #${n}`, head.split('\r\n')[0], 'auth', auth ? auth[1] : null);
      if (n === 1) {
        sock.end('HTTP/1.1 403 Forbidden\r\nx-reject-reason: machine revoked\r\nContent-Length: 0\r\n\r\n');
        return;
      }
      const key = (/\r\nSec-WebSocket-Key: ([^\r]*)/i.exec(head) as RegExpExecArray)[1];
      const accept = createHash('sha1').update(key + GUID).digest('base64');
      sock.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\nX-App-Capabilities: a, b c,a\r\n\r\n`);
      open = true;
    }
    while (buf.length >= 6) {
      const len = buf[1] & 0x7f;
      if (buf.length < 6 + len) return;
      const mask = buf.subarray(2, 6);
      const payload = Buffer.from(buf.subarray(6, 6 + len));
      for (let i = 0; i < len; i++) payload[i] ^= mask[i & 3];
      const op = buf[0] & 0x0f;
      buf = buf.subarray(6 + len);
      if (op === 8) {
        console.log(`server #${n} close frame`, payload.readUInt16BE(0));
        sock.end(frame(8, payload));
        return;
      }
      const msg = JSON.parse(payload.toString()) as { type: string; seq?: number };
      console.log(`server #${n} got`, msg.type, msg.seq ?? '');
      if (msg.type === 'ready') {
        // both frames in one write: the client reads them in one chunk (deterministic order)
        sock.write(Buffer.concat([
          frame(1, Buffer.from(JSON.stringify({ type: 'task', id: 't1' }))),
          frame(1, Buffer.from(JSON.stringify({ type: 'task', id: 't2' }))),
        ]));
      } else if (msg.type === 'done' && msg.seq === 2) {
        const reason = Buffer.from('server restart');
        const p = Buffer.alloc(2 + reason.length);
        p.writeUInt16BE(1012, 0);
        reason.copy(p, 2);
        sock.write(frame(8, p));
      }
    }
  });
  sock.on('error', () => {});
});

class Connection {
  private ws: WebSocketLike | null = null;
  private seq = 0;
  private reconnects = 0;
  private serverUrl: string;
  private apiKey: string;
  constructor(serverUrl: string, apiKey: string) {
    this.serverUrl = serverUrl;
    this.apiKey = apiKey;
  }

  connect(): void {
    if (this.ws && this.ws.readyState !== WebSocket.CLOSED) return;
    const wsUrl = this.serverUrl.replace(/^http/, 'ws') + '/daemon/connect';
    const wsOptions = {
      ...buildWebSocketOptions(wsUrl, process.env),
      headers: { Authorization: `Bearer ${this.apiKey}` },
    };
    console.log('proxy', Boolean(wsOptions?.agent));
    // as connection.ts: the listeners are attached through WebSocketLike's overloaded `on` (the overloaded-listener
    // slot, codegen/erasedslot.rs)
    const ws: WebSocketLike = new WebSocket(wsUrl, wsOptions);
    this.ws = ws;
    ws.on('upgrade', (response) => {
      console.log('upgrade', response.statusCode, JSON.stringify(parseServerCapabilitiesHeader(response.headers['x-app-capabilities'])));
    });
    ws.on('open', () => {
      console.log('open', ws.readyState === WebSocket.OPEN);
      this.send({ type: 'ready' });
    });
    ws.on('message', (data: Buffer) => {
      const msg = JSON.parse(data.toString()) as { type: string; id: string };
      console.log('message', msg.type, msg.id);
      this.send({ type: 'done', seq: ++this.seq });
    });
    ws.on('close', (code, reasonBuffer) => {
      console.log('close', code, JSON.stringify(reasonBuffer.toString()), 'is current', this.ws === ws);
      if (this.ws !== ws) return;
      this.ws = null;
      if (this.reconnects++ < 1) {
        this.connect();
      } else {
        server.close(() => console.log('server closed'));
      }
    });
    ws.on('unexpected-response', (_request, response) => {
      const reason = response.headers['x-reject-reason'];
      const statusCode = response.statusCode ?? 0;
      console.log(`handshake rejected (status=${statusCode}, reject_reason=${reason})`);
      try { ws.terminate(); } catch { /* ignore */ }
    });
    ws.on('error', (err) => {
      console.log('error', err.message);
    });
  }

  send(msg: { type: string; seq?: number }): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }
}

delete process.env.HTTPS_PROXY;
server.listen(0, '127.0.0.1', () => {
  const port = (server.address() as net.AddressInfo).port;
  new Connection(`http://127.0.0.1:${port}`, 'k-123').connect();
});
