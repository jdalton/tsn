// Tests cross-file validation rules: the three rule modules each export a rules array, validator combines them, and main validates field by field and summarizes errors.
import type { FormInput, FormReport } from "./types.ts";
import { validateForm } from "./validator.ts";

interface Sample extends FormInput {
  label: string;
}

const samples: Sample[] = [
  { label: "齐全", name: "Ada Lovelace", email: "ada@example.com", password: "Secret123" },
  { label: "全空", name: "", email: "", password: "abc" },
  { label: "多处错", name: "A", email: "ada@@example.com", password: "secret 123" },
  { label: "域名缺角", name: "Ada!", email: "ada@example", password: "SECRET123" },
  { label: "短名无数字", name: "  ", email: "ada@example.com", password: "Abcdefgh" },
  { label: "密码带空格", name: "Zoe", email: "zoe@ex.", password: "Abc 1234" },
];

let passed = 0;
let totalErrors = 0;
const passedLabels: string[] = [];
const allErrors: string[] = [];

for (const sample of samples) {
  const report: FormReport = validateForm(
    sample.name,
    sample.email,
    sample.password,
  );
  const state = report.passed ? "通过" : "未通过";
  console.log("[" + sample.label + "] " + state + " 错误数 " + report.errorCount);
  for (const field of report.reports) {
    const shown = field.value === "" ? "(空)" : field.value;
    if (field.errors.length === 0) {
      console.log("  " + field.field + " [" + shown + "] ok");
    } else {
      console.log("  " + field.field + " [" + shown + "] " + field.errors.join(" | "));
      for (const message of field.errors) allErrors.push(message);
    }
  }
  totalErrors += report.errorCount;
  if (report.passed) {
    passed += 1;
    passedLabels.push(sample.label);
  }
}

console.log("==== 汇总 ====");
console.log("样本 " + samples.length + " 通过 " + passed + " 错误合计 " + totalErrors);
console.log("通过样本 " + passedLabels.join(","));
console.log("错误条目 " + allErrors.length + " 应与合计一致 " + (allErrors.length === totalErrors));

const kinds: string[] = [];
const counts: Record<string, number> = {};
for (const message of allErrors) {
  if (counts[message] === undefined) {
    counts[message] = 1;
    kinds.push(message);
  } else {
    counts[message] += 1;
  }
}

console.log("错误种类 " + kinds.length);
for (const kind of kinds) {
  console.log("  " + counts[kind] + " x " + kind);
}

let maxKind = "";
let maxCount = 0;
for (const kind of kinds) {
  if (counts[kind] > maxCount) {
    maxCount = counts[kind];
    maxKind = kind;
  }
}
console.log("最高频错误 " + maxCount + " x " + maxKind);
