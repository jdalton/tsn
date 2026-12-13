// 期望运行时报错：TsnUnsupportedError
// 编译环境：TSN_STRICT_UNSUPPORTED=0
// tsn-types: node
// pi's grep.ts: in an async IIFE's try block, a closure created before the const it captures (`const cleanup = () => … onAbort …`
// before `const onAbort = …`), and a later statement of the same block that is runtime-unsupported (here fs.watch): the box built at
// the try block's head was lost (gcc: b_onAbort undeclared).
import { watch } from "node:fs";

function run(): Promise<string> {
  return new Promise((resolve) => {
    (async () => {
      const log: string[] = [];
      try {
        await Promise.resolve();
        const cleanup = () => { log.push("cleanup"); log.push(typeof onAbort); };
        const onAbort = () => { log.push("abort"); };
        onAbort();
        cleanup();
        const w = watch(".", () => {});
        w.close();
        resolve(log.join(","));
      } catch (e) {
        log.push((e as Error).name);
        resolve(log.join(","));
      }
    })();
  });
}
run().then((s) => console.log(s));
