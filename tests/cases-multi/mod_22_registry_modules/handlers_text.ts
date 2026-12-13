// Text processor module: registers upper, repeat and count at the module top level, demonstrating the side effect of registering on evaluation.
import { registerHandler } from "./registry.ts";

console.log("handlers_text 开始注册");

registerHandler("upper", "转大写", (input) => input.toUpperCase());

registerHandler("repeat", "按次数重复", (input) => {
  const parts = input.split(":");
  const count = Number(parts[0]);
  const text = parts.length > 1 ? parts[1] : "";
  if (count < 0) return "";
  return text.repeat(count);
});

registerHandler("count", "字符计数", (input) => String(input.length));

console.log("handlers_text 注册完成: upper,repeat,count");
