// (an HTTP/1.1 Agent like buildDirectFetchDispatcher / buildIsolatedFetchDispatcher), against a local node:http server:
// GET / POST bodies, request and response headers, redirects, status codes, a closed dispatcher, connection refused.
import { fetch, Agent, type Dispatcher } from 'undici';
import * as http from 'http';
import type { AddressInfo } from 'net';

const HTTP1_ONLY = { allowH2: false } as const;

function describe(e: unknown): string {
  if (!(e instanceof TypeError)) return 'not a TypeError';
  const cause = e.cause;
  if (!(cause instanceof Error)) return `${e.name} ${e.message} / no cause`;
  return `${e.name} ${e.message} / ${cause.name} ${cause.message} ${(cause as NodeJS.ErrnoException).code}`;
}

const server = http.createServer((req, res) => {
  let body = '';
  req.on('data', (c: Buffer) => { body += c.toString(); });
  req.on('end', () => {
    const auth = req.headers['authorization'] ?? '-';
    const ct = req.headers['content-type'] ?? '-';
    if (req.url === '/redirect') {
      res.writeHead(302, { Location: '/text' });
      res.end();
      return;
    }
    if (req.url === '/missing') {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('no such thing');
      return;
    }
    if (req.url === '/json') {
      res.writeHead(200, { 'Content-Type': 'application/json', 'X-Echo-Method': req.method ?? '' });
      res.end(JSON.stringify({ method: req.method, auth, ct, body }));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'X-Thing': 'a' });
    res.end(`hello ${req.method} ${req.url} auth=${auth}`);
  });
});

async function main(port: number): Promise<void> {
  const base = `http://127.0.0.1:${port}`;

  const r1 = await fetch(`${base}/text`);
  console.log('plain', r1.status, r1.statusText, r1.headers.get('content-type'), r1.headers.get('x-thing'), await r1.text());

  const direct: Dispatcher = new Agent(HTTP1_ONLY);
  const r2 = await fetch(`${base}/json`, {
    method: 'POST',
    headers: { Authorization: 'Bearer k', 'Content-Type': 'application/json' },
    body: JSON.stringify({ a: 1 }),
    dispatcher: direct,
  });
  const j = (await r2.json()) as { method: string; auth: string; ct: string; body: string };
  console.log('post', r2.status, r2.headers.get('x-echo-method'), j.method, j.auth, j.ct, j.body);

  const isolated = new Agent({
    ...HTTP1_ONLY,
    connect: { timeout: 2000 },
    headersTimeout: 2000,
    bodyTimeout: 2000,
  });
  const r3 = await fetch(new URL('/redirect', base), { dispatcher: isolated });
  console.log('redirect', r3.status, r3.redirected, r3.url.replace(String(port), 'PORT'), await r3.text());

  const r4 = await fetch(`${base}/missing`, { dispatcher: isolated, redirect: 'manual' });
  console.log('missing', r4.status, r4.ok, await r4.text());

  console.log('before close', isolated.closed, isolated.destroyed);
  await isolated.close();
  console.log('after close', isolated.closed, isolated.destroyed);
  try {
    await fetch(`${base}/text`, { dispatcher: isolated });
    console.log('closed agent: no error');
  } catch (e) {
    console.log('closed agent:', describe(e));
  }

  await direct.destroy();
  try {
    await fetch(`${base}/text`, { dispatcher: direct });
  } catch (e) {
    console.log('destroyed agent:', describe(e));
  }

  await new Promise<void>((resolve) => server.close(() => resolve()));
  try {
    await fetch(`${base}/text`);
  } catch (e) {
    console.log('refused:', describe(e).split(String(port)).join('PORT'));
  }
}

server.listen(0, '127.0.0.1', () => {
  main((server.address() as AddressInfo).port).then(() => console.log('done'));
});
