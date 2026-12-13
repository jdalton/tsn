// `reused ?? { width: -1, lines: [], cache: new Map() }` unioned with an interface whose field is string[]: the literal's
// `lines: never[]` folds into string[] (pi-tui's Markdown.render RenderedBlock)
interface RenderedBlock { width: number; next: string | undefined; lines: string[]; cache: Map<string, string[]> }
function render(prev: Map<string, RenderedBlock>, key: string, w: number): string[] {
  const reused = prev.get(key);
  const next: string | undefined = key.length > 1 ? "x" : undefined;
  const block = reused ?? { width: -1, next, lines: [], cache: new Map() };
  if (block.width !== w) fill(block, w);
  prev.set(key, block);
  const out: string[] = [];
  for (const line of block.lines) out.push(line);
  return out;
}
function fill(b: RenderedBlock, w: number): void {
  const lines: string[] = [];
  for (let i = 0; i < 2; i++) lines.push("w" + w + ":" + i);
  b.lines = lines;
  b.width = w;
  b.cache.set("k" + w, lines);
}
const m = new Map<string, RenderedBlock>();
console.log(render(m, "ab", 3).join("|"), render(m, "ab", 3).join("|"), render(m, "ab", 4).join("|"), m.get("ab")!.cache.size);
