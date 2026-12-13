// A Transform subclass whose _transform declares narrower parameter types than the lib's (`chunk: Buffer, _encoding:
// converts the lib's arguments to the override's representation (codegen/vslots.rs shim).
import { Transform, type TransformCallback } from "node:stream";

class ByteLimitTransform extends Transform {
  private bytesReceived = 0;
  private limitExceeded = false;
  private readonly limit: number;

  constructor(limit: number) {
    super();
    this.limit = limit;
  }

  override _transform(chunk: Buffer, _encoding: BufferEncoding, callback: TransformCallback) {
    this.bytesReceived += chunk.length;
    if (this.bytesReceived > this.limit) {
      this.limitExceeded = true;
      callback(new Error(`exceeds ${this.limit} bytes`));
      return;
    }
    callback(null, chunk);
  }

  get exceeded(): boolean {
    return this.limitExceeded;
  }
}

function run(limit: number, parts: string[]): void {
  const t = new ByteLimitTransform(limit);
  const out: string[] = [];
  t.on("data", (d: Buffer) => out.push(d.toString()));
  t.on("error", (e: Error) => console.log(limit, "error", e.message, t.exceeded));
  t.on("end", () => console.log(limit, "end", out.join("|"), t.exceeded));
  for (const p of parts) t.write(Buffer.from(p));
  t.end();
}
run(100, ["ab", "cd"]);
run(3, ["ab", "cd"]);
