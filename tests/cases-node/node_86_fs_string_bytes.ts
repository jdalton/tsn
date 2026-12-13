// Bytes when reading and writing files: invalid UTF-8 becomes replacement characters on read, and lone surrogate code units become replacement characters on write.
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
function units(s: string): string {
  const parts: string[] = [];
  for (let i = 0; i < s.length; i++) parts.push(s.charCodeAt(i).toString(16));
  return parts.join(" ");
}
const dir = mkdtempSync(join(tmpdir(), "tsn-str-"));
const f = join(dir, "数据😀.txt");
const lone = "a" + "\uD83D" + "b中" + "\uDE00" + "c😀";
writeFileSync(f, lone);
const back = readFileSync(f, "utf8");
console.log(lone.length, back.length, units(back), back === lone);
writeFileSync(f, "héllo 世界 😀\n第二行");
const text = readFileSync(f, "utf8");
console.log(text.length, text.split("\n").length, text.indexOf("😀"), text.charCodeAt(1), text.slice(6, 8));
process.stdout.write("写出去：" + "\uD83D" + "|" + "\uDE00" + "|😀\n");
rmSync(dir, { recursive: true });
