// node:stream/consumers (v2 built-in module): a stream's whole contents as text / a JSON value / a Buffer / a
// Uint8Array / an ArrayBuffer / a Blob, as Node 24's lib/stream/consumers.js. The stream is whatever `for await` reads: a Readable,
// a web ReadableStream, or any AsyncIterable of chunks (bytes or strings) — a string chunk is text already, a byte chunk is
// decoded as UTF-8 across chunk boundaries.
import { Blob } from "../internal/blob.ts";
import { Buffer } from "../buffer.ts";
import { ArrayBuffer, TextDecoder, Uint8Array } from "../internal/bytes.ts";

export async function blob(stream: any): Promise<Blob> {
  const chunks: unknown[] = [];
  for await (const chunk of stream) chunks.push(chunk);
  return new Blob(chunks);
}

export async function arrayBuffer(stream: any): Promise<ArrayBuffer> {
  return (await blob(stream)).arrayBuffer();
}

// Node 24, lib/stream/consumers.js. Unlike buffer(), return a plain byte view.
export async function bytes(stream: any): Promise<Uint8Array> {
  return new Uint8Array(await arrayBuffer(stream));
}

export async function buffer(stream: any): Promise<Buffer> {
  return Buffer.from(await arrayBuffer(stream));
}

export async function text(stream: any): Promise<string> {
  const dec = new TextDecoder();
  let res = "";
  for await (const chunk of stream) {
    if (typeof chunk === "string") res += chunk;
    else res += dec.decode(chunk, { stream: true });
  }
  res += dec.decode();   // the rest of a character whose bytes were split between two chunks
  return res;
}

export async function json(stream: any): Promise<any> {
  return JSON.parse(await text(stream));
}

export default { arrayBuffer: arrayBuffer, blob: blob, buffer: buffer, bytes: bytes, json: json, text: text };
