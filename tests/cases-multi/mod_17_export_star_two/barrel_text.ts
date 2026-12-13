// Text barrel: uses export * to re-export all named exports of text_ops, and also provides barrel metadata.
import { countVowels, truncate } from "./text_ops.ts";

console.log("[barrel_text] 顶层副作用：文本导出已转发");

export * from "./text_ops.ts";

export const TEXT_BARREL = "text";
export const TEXT_BARREL_TAG = "barrel-" + TEXT_BARREL;

export function describeTextBarrel(): string {
  const sample = truncate("barrel", 3);
  const vowels = countVowels("barrel");
  return TEXT_BARREL_TAG + " truncate=" + sample + " vowels=" + vowels;
}
