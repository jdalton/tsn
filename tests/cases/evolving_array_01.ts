// An evolving array: const props = [], then only strings / numbers are pushed: stored as string[] / number[] (yaml's stringifyProps, foldFlowLines)
function props(anchor: string | null, tag: string | null): string {
  const props = [];
  if (anchor) props.push(`&${anchor}`);
  if (tag) props.push(tag);
  return props.join(" ");
}
function folds(text: string): number[] {
  const folds = [];
  for (let i = 0; i < text.length; ++i) if (text[i] === " ") folds.push(i);
  if (folds.length === 0) return [];
  const out: number[] = folds;
  return out.concat(folds.length);
}
console.log(JSON.stringify(props("a", "!t")), JSON.stringify(props(null, null)), folds("a b  c").join(","));
const mixed = [];
mixed.push(1);
mixed.push("x");
console.log(mixed.length, mixed.join("|"));
