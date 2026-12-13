// Math processor module: registers add and mul with the registry at the module top level, completing registration on import.
import { registerHandler } from "./registry.ts";

console.log("handlers_math 开始注册");

registerHandler("add", "整数求和", (input) => {
  const parts = input.split(",");
  let total = 0;
  for (const part of parts) {
    total += Number(part);
  }
  return String(total);
});

registerHandler("mul", "整数连乘", (input) => {
  const parts = input.split(",");
  let total = 1;
  for (const part of parts) {
    total *= Number(part);
  }
  return String(total);
});

console.log("handlers_math 注册完成: add,mul");
