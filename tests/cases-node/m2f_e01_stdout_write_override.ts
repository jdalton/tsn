// process.stdout.write replaced on the instance (pi's output-guard.ts takeOverStdout): Writable.write's own C parameters
// (encoding as a string-or-undefined) are passed to the replacement function, whose encoding parameter is a dynamic value
// (BufferEncoding | callback). gcc rejected the generated call before (incompatible type for argument 3). Direct calls
// process.stdout.write(…) reach the replacement too (they used to call lib/node's stdout_write and skip it), also the
// write(chunk, cb) form.
import * as fs from "node:fs";
const out = process.stdout;
const seen: string[] = [];
process.stdout.write = ((
  chunk: string | Uint8Array,
  encodingOrCallback?: BufferEncoding | ((error?: Error | null) => void),
  callback?: (error?: Error | null) => void,
): boolean => {
  seen.push(String(chunk).trim() + "|" + typeof encodingOrCallback + "|" + String(typeof encodingOrCallback === "function" ? "fn" : encodingOrCallback) + "|" + typeof callback);
  if (typeof encodingOrCallback === "function") encodingOrCallback(null);
  else if (callback) callback(null);
  return seen.length % 2 === 0;
}) as typeof process.stdout.write;
console.error(process.stdout.write("one\n"));
console.error(process.stdout.write("two\n", "utf8"));
console.error(process.stdout.write("three\n", "utf8", (e) => seen.push("cb3 " + String(e))));
console.error(process.stdout.write("four\n", (e) => seen.push("cb4 " + String(e))));
console.error(out.write("five\n"));
for (const s of seen) fs.writeSync(1, s + "\n");
