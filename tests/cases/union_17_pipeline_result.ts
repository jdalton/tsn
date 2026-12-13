// Tests pipeline result unions: discriminate ok/value from a failure reason, and take a fallback value after failure.
type Reason = "empty" | "negative" | "range";

type StageResult =
  | { ok: true; value: number }
  | { ok: false; reason: Reason; input: number };

function parseStage(input: number | undefined): StageResult {
  if (input === undefined) {
    return { ok: false, reason: "empty", input: -1 };
  }
  if (input < 0) {
    return { ok: false, reason: "negative", input: input };
  }
  if (input > 1000) {
    return { ok: false, reason: "range", input: input };
  }
  return { ok: true, value: input };
}

function reasonLabel(reason: Reason): string {
  switch (reason) {
    case "empty":
      return "E";
    case "negative":
      return "N";
    case "range":
      return "R";
    default: {
      const _x: never = reason;
      return _x;
    }
  }
}

const inputs: (number | undefined)[] = [12, undefined, -5, 100, 2500, 7, 0, 42, undefined];
let okCount = 0;
let failCount = 0;
let valueSum = 0;
let recovered = 0;
let failures = "";
let sawEmpty = false;
let sawNegative = false;
for (const input of inputs) {
  const result = parseStage(input);
  if (result.ok) {
    okCount++;
    valueSum += result.value;
  } else {
    failCount++;
    const piece = reasonLabel(result.reason) + ":" + result.input;
    failures = failures.length === 0 ? piece : failures + "," + piece;
    recovered += 10;
    if (result.reason === "empty") sawEmpty = true;
    if (result.reason === "negative") sawNegative = true;
  }
}
const fallback = failCount > 0 ? valueSum / okCount : valueSum;
console.log("inputs", inputs.length, "ok", okCount, "fail", failCount, "sum", valueSum);
console.log("recovered", recovered, "fallback", fallback);
console.log("failures", failures);
console.log("saw-empty", sawEmpty, "saw-negative", sawNegative);
