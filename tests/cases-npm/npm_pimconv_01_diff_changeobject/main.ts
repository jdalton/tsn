// pi edit-diff.ts: a parameter typed with the package's generic interface `Diff.ChangeObject<string>[]` (the stub declares ChangeObject<ValueT>)
import * as Diff from "diff";

function render(parts: Diff.ChangeObject<string>[]): string[] {
  const out: string[] = [];
  for (const part of parts) {
    const tag = part.added ? "+" : part.removed ? "-" : " ";
    const raw = part.value.split("\n");
    if (raw[raw.length - 1] === "") raw.pop();
    for (const line of raw) out.push(`${tag}${line} (${part.count})`);
  }
  return out;
}

const parts = Diff.diffLines("a\nb\nc\n", "a\nB\nc\nd\n");
const first: Diff.ChangeObject<string> | undefined = parts[0];
console.log(render(parts).join("\n"));
console.log(first?.value === "a\n", parts.length);
