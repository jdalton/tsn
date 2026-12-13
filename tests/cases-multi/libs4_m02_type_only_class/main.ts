import type { Box, Big } from "./a.js";
function show(b: Box | null): string {
  return b === null ? "none" : "box";
}
const bs: Big[] = [];
console.log(show(null), bs.length);
