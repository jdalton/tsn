// Readable.from of any iterable, stream.finished and readline questions with a signal, Dir callbacks
import { finished, PassThrough, Readable, Writable } from "node:stream";
import { finished as finishedP } from "node:stream/promises";
import * as readline from "node:readline";
import * as readlineP from "node:readline/promises";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

async function all(r: Readable): Promise<unknown[]> {
  const out: unknown[] = [];
  for await (const x of r) out.push(x);
  return out;
}
class Countdown {
  n: number;
  constructor(n: number) {
    this.n = n;
  }
  *[Symbol.iterator](): Generator<number> {
    for (let i = this.n; i > 0; i--) yield i;
  }
}
const asyncIterable = {
  [Symbol.asyncIterator]() {
    let i = 0;
    return {
      async next() {
        return i < 3 ? { value: "a" + i++, done: false } : { value: undefined, done: true };
      },
      async return() {
        console.log("returned");
        return { value: undefined, done: true };
      },
    };
  },
};
async function from(): Promise<void> {
  console.log(await all(Readable.from(new Set([1, 2, 3]))));
  console.log(await all(Readable.from(new Map([["k", 1]]))));
  console.log(await all(Readable.from(new Countdown(3))));
  console.log(await all(Readable.from(asyncIterable)));
  console.log(await all(Readable.from([1, Promise.resolve(2), 3])));
  console.log(await all(Readable.from(new Uint8Array([7, 8]))));
  console.log(await all(Readable.from("text")));
  console.log(await all(Readable.from(Buffer.from("text"), { objectMode: false })));
  console.log(await all(Readable.from([1, 2, 3].values())));
  console.log(await all(Readable.from(["x", "y"], { encoding: "utf8", objectMode: false } as any)));
  for await (const x of Readable.from(asyncIterable)) {
    console.log("first", x);
    break;
  }
  try {
    await all(Readable.from([1, null]));
  } catch (e: any) {
    console.log(e.code, e.message);
  }
  for (const bad of [5, null, undefined, {}]) {
    try {
      Readable.from(bad as any);
    } catch (e: any) {
      console.log(e.code, e.message);
    }
  }
}
async function ends(): Promise<void> {
  const a = new AbortController();
  const s = new PassThrough();
  await new Promise<void>((done) => {
    finished(s, { signal: a.signal }, (err: any) => {
      console.log("finished", err.name, err.code, err.message, err.cause);
      done();
    });
    a.abort("why");
  });
  console.log(s.listenerCount("close"), s.destroyed);
  await finishedP(s, { signal: AbortSignal.abort("before") }).catch((e: any) => console.log(e.name, e.cause));
  const b = new AbortController();
  const w = new Writable({ write: (c, e, cb) => cb() });
  const p = finishedP(w, { signal: b.signal });
  w.end("x");
  console.log(await p);
  b.abort();
  try {
    finished(w, { signal: 5 as any }, () => {});
  } catch (e: any) {
    console.log(e.code, e.message);
  }
}
async function ask(): Promise<void> {
  const input = new PassThrough(), output = new PassThrough();
  const shown = (): unknown => {
    const b = output.read();
    return b === null ? null : b.toString();
  };
  const rl = readlineP.createInterface({ input, output });
  const a = new AbortController();
  const q = rl.question("name? ", { signal: a.signal });
  input.write("joe\n");
  console.log(await q, [shown()]);
  a.abort();
  const b = new AbortController();
  const q2 = rl.question("again? ", { signal: b.signal });
  b.abort("enough");
  await q2.catch((e: any) => console.log(e.name, e.code, e.cause));
  console.log([shown()]);
  await rl.question("now? ", { signal: b.signal }).catch((e: any) => console.log(e.name, e.code, e.cause));
  console.log([shown()]);
  const q3 = rl.question("last? ");
  input.write("ok\n");
  console.log(await q3);
  rl.close();
  const in2 = new PassThrough();
  const rc = readline.createInterface({ input: in2 });
  const c = new AbortController();
  rc.question("", { signal: c.signal }, (x) => console.log("never", x));
  c.abort();
  rc.on("line", (l) => {
    console.log("line", l);
    rc.close();
  });
  const closed = new Promise((r) => rc.on("close", r));
  in2.write("hello\n");
  await closed;
}
async function dirs(): Promise<void> {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-dir-"));
  fs.writeFileSync(path.join(d, "a"), "");
  const dir: any = fs.opendirSync(d);
  await new Promise<void>((done) =>
    dir.read((err: unknown, e: any) => {
      console.log(err, e.name);
      dir.read((err2: unknown, e2: unknown) => {
        console.log(err2, e2);
        dir.close((err3: unknown) => {
          console.log(err3 === null || err3 === undefined);
          dir.close((err4: any) => {
            console.log(err4.code);
            done();
          });
        });
      });
    }),
  );
  fs.rmSync(d, { recursive: true });
}
from().then(ends).then(ask).then(dirs);
