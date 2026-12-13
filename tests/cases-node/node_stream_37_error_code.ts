// Reading err.code from a stream error through an intersection type (Error & { code?: string }).
import { Writable } from "node:stream";
const w6 = new Writable({ write(c, e, cb) { cb(); } });
w6.on("error", (e: Error) => {
  console.log("a", (e as NodeJS.ErrnoException).code);
  console.log("b", (e as any).code);
  const x = e as Error & { code?: string };
  console.log("c", x.code);
  console.log("d", String(e));
});
w6.end();
w6.write("x");
