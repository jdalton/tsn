// TypeScript 7's SyncRpcChannel talks to its child through these pipe handles.
import { spawn } from "node:child_process";
import { readSync, writeSync } from "node:fs";

const child = spawn("cat", [], { stdio: ["pipe", "pipe", "pipe"] });
type Pipe = { _handle: { fd: number; setBlocking(on: boolean): number }; unref(): void; ref(): void };
const input = child.stdin! as unknown as Pipe;
const output = child.stdout! as unknown as Pipe;
const err = child.stderr! as unknown as Pipe;
console.log(typeof output._handle, output._handle.fd >= 0, input._handle.fd >= 0, err._handle.fd >= 0);
console.log(output._handle.setBlocking(true), input._handle.setBlocking(true));
child.stdout!.pause();
output.unref();
input.unref();
const bytes = Buffer.from("hello");
const buf = Buffer.alloc(5);
console.log(writeSync(input._handle.fd, bytes, 0, bytes.length));
console.log(readSync(output._handle.fd, buf, 0, buf.length, null), buf.toString());
output.ref();
child.stdin!.end();
child.stdout!.resume();
child.on("close", () => console.log("closed", output._handle === null, input._handle === null));
