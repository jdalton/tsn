// Name rule module: checks non-empty, length range and character set; each rule reports only its own errors.
import type { FieldRule } from "./types.ts";

const NAME_ALLOWED = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ .-";

function onlyAllowed(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    if (NAME_ALLOWED.indexOf(value.charAt(i)) < 0) {
      return false;
    }
  }
  return true;
}

export const NAME_RULES: FieldRule[] = [
  (value) => {
    if (value.trim() === "") return ["姓名不能为空"];
    return [];
  },
  (value) => {
    if (value.length < 2 || value.length > 20) {
      return ["姓名长度需在 2 到 20 之间"];
    }
    return [];
  },
  (value) => {
    if (!onlyAllowed(value)) return ["姓名只能包含字母、空格、点或连字符"];
    return [];
  },
];
