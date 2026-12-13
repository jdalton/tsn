// Validator module: combines field values and rule arrays into a form report, accumulating errors and giving an overall pass/fail result.
import type { FieldReport, FieldRule, FormReport } from "./types.ts";
import { NAME_RULES } from "./rules_name.ts";
import { EMAIL_RULES } from "./rules_email.ts";
import { PASSWORD_RULES } from "./rules_password.ts";

export function validateField(
  field: string,
  value: string,
  rules: FieldRule[],
): FieldReport {
  const errors: string[] = [];
  for (const rule of rules) {
    const found = rule(value);
    for (const message of found) {
      errors.push(message);
    }
  }
  return { field: field, value: value, errors: errors };
}

export function validateForm(
  name: string,
  email: string,
  password: string,
): FormReport {
  const reports: FieldReport[] = [];
  reports.push(validateField("name", name, NAME_RULES));
  reports.push(validateField("email", email, EMAIL_RULES));
  reports.push(validateField("password", password, PASSWORD_RULES));

  let errorCount = 0;
  for (const report of reports) {
    errorCount += report.errors.length;
  }
  return {
    reports: reports,
    errorCount: errorCount,
    passed: errorCount === 0,
  };
}
