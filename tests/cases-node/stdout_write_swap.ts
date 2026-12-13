// Replacing process.stdout.write on the instance and restoring it (pi's coding-agent/src/core/output-guard.ts).
const lines: string[] = [];
const original = process.stdout.write;
const raw = process.stdout.write.bind(process.stdout) as (chunk: string, cb?: (error?: Error | null) => void) => boolean;
process.stdout.write = ((
  chunk: string | Uint8Array,
  encodingOrCallback?: BufferEncoding | ((error?: Error | null) => void),
  callback?: (error?: Error | null) => void,
): boolean => {
  lines.push(String(chunk));
  if (typeof encodingOrCallback === "function") return raw("[taken] " + String(chunk), encodingOrCallback);
  return raw("[taken] " + String(chunk), callback);
}) as typeof process.stdout.write;
process.stdout.write("one\n");
process.stdout.write("two\n", () => {});
process.stdout.write = original;
process.stdout.write("three\n");
console.log(lines.length, JSON.stringify(lines));
