// Tests log formatting with typeof narrowing: number/string/boolean fields are each encoded separately.
type FieldValue = number | string | boolean;

function formatField(value: FieldValue): string {
  if (typeof value === "number") {
    return "num=" + value;
  }
  if (typeof value === "string") {
    return "str=" + value;
  }
  return "bool=" + (value ? "true" : "false");
}

function checksum(values: FieldValue[]): number {
  let sum = 0;
  for (const value of values) {
    if (typeof value === "number") {
      sum += value;
    } else if (typeof value === "string") {
      sum += value.length * 10;
    } else if (value) {
      sum += 100;
    }
  }
  return sum;
}

const batchA: FieldValue[] = [200, "served", true, 0.5, "api", false];
const batchB: FieldValue[] = ["cache", 304, false, "hit", 12, true];
const batchC: FieldValue[] = [500, "error", true, -3, "retry", false];

const batches: FieldValue[][] = [batchA, batchB, batchC];
let numbers = 0;
let strings = 0;
let booleans = 0;
let totalChecksum = 0;
let nonEmptyStrings = 0;
let fieldCount = 0;
let rendered = "";
for (const batch of batches) {
  for (const value of batch) {
    fieldCount++;
    if (typeof value === "number") numbers++;
    else if (typeof value === "string") {
      strings++;
      if (value.length > 0) nonEmptyStrings++;
    } else booleans++;
    if (fieldCount <= 8) {
      const piece = formatField(value);
      rendered = rendered.length === 0 ? piece : rendered + " " + piece;
    }
  }
  totalChecksum += checksum(batch);
}
const avgChecksum = totalChecksum / batches.length;
console.log("fields", fieldCount, "numbers", numbers, "strings", strings, "booleans", booleans);
console.log("checksum", totalChecksum, "avg", avgChecksum, "nonEmptyStrings", nonEmptyStrings);
console.log(rendered);
console.log("batch-sizes", batchA.length, batchB.length, batchC.length);
