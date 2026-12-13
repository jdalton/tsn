// Password rule module: checks non-empty, length, digits, uppercase letters and whitespace characters; the rules do not substitute for one another.
import type { FieldRule } from "./types.ts";

function hasDigit(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const ch = value.charAt(i);
    if (ch >= "0" && ch <= "9") return true;
  }
  return false;
}

function hasUpper(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const ch = value.charAt(i);
    if (ch >= "A" && ch <= "Z") return true;
  }
  return false;
}

function hasSpace(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const ch = value.charAt(i);
    if (ch === " " || ch === "\t") return true;
  }
  return false;
}

export const PASSWORD_RULES: FieldRule[] = [
  (value) => {
    if (value === "") return ["密码不能为空"];
    return [];
  },
  (value) => {
    if (value.length < 8) return ["密码至少 8 位"];
    return [];
  },
  (value) => {
    if (!hasDigit(value)) return ["密码需要包含数字"];
    return [];
  },
  (value) => {
    if (!hasUpper(value)) return ["密码需要包含大写字母"];
    return [];
  },
  (value) => {
    if (hasSpace(value)) return ["密码不能包含空白字符"];
    return [];
  },
];
