// Email rule module: checks non-empty, the number of @ signs, the local part and the domain dots, reporting errors per rule.
import type { FieldRule } from "./types.ts";

function atCount(value: string): number {
  let count = 0;
  for (let i = 0; i < value.length; i++) {
    if (value.charAt(i) === "@") count += 1;
  }
  return count;
}

function localLength(value: string): number {
  const at = value.indexOf("@");
  if (at < 0) return value.length;
  return at;
}

export const EMAIL_RULES: FieldRule[] = [
  (value) => {
    if (value.trim() === "") return ["邮箱不能为空"];
    return [];
  },
  (value) => {
    if (atCount(value) !== 1) return ["邮箱必须恰好包含一个 @"];
    return [];
  },
  (value) => {
    if (value.indexOf("@") <= 0) return ["邮箱本地部分不能为空"];
    return [];
  },
  (value) => {
    const at = value.indexOf("@");
    if (at >= 0 && value.indexOf(".", at + 1) < 0) {
      return ["邮箱域名缺少点号"];
    }
    return [];
  },
  (value) => {
    if (localLength(value) > 20) return ["邮箱本地部分过长"];
    return [];
  },
];
