// Test distinguishing error types with instanceof: validation, timeout, business and ordinary errors are classified separately, with subclasses checked before base classes.
class AppError extends Error {
  code: number;
  constructor(msg: string, code: number) {
    super(msg);
    this.code = code;
    this.name = "AppError";
  }
}

class ValidationError extends AppError {
  constructor(msg: string) {
    super(msg, 400);
    this.name = "ValidationError";
  }
}

class TimeoutError extends AppError {
  constructor(msg: string) {
    super(msg, 504);
    this.name = "TimeoutError";
  }
}

class BusinessError extends AppError {
  constructor(msg: string) {
    super(msg, 409);
    this.name = "BusinessError";
  }
}
function perform(i: number): number {
  const m = i % 7;
  if (m === 0) throw new ValidationError("invalid input " + i);
  if (m === 1) throw new TimeoutError("timeout " + i);
  if (m === 2) throw new BusinessError("conflict " + i);
  if (m === 3) throw new AppError("generic app " + i, 500);
  if (m === 4) throw new Error("plain " + i);
  if (m === 5) throw "raw failure " + i;
  return i * 3;
}

let ok = 0;
let validation = 0;
let timeout = 0;
let business = 0;
let genericApp = 0;
let plain = 0;
let raw = 0;
let baseSeen = 0;
let codeSum = 0;
let rawText = "";
let total = 0;

for (let i = 0; i < 30; i++) {
  try {
    total += perform(i);
    ok++;
  } catch (e) {
    if (e instanceof ValidationError) validation++;
    else if (e instanceof TimeoutError) timeout++;
    else if (e instanceof BusinessError) business++;
    else if (e instanceof AppError) genericApp++;
    else if (e instanceof Error) plain++;
    else {
      raw++;
      rawText = String(e);
    }
    if (e instanceof AppError) {
      baseSeen++;
      codeSum += e.code;
    }
  }
}

console.log("ops", 30, "ok", ok, "total", total);
console.log("validation", validation, "timeout", timeout, "business", business);
console.log("genericApp", genericApp, "plain", plain, "raw", raw, "rawText", rawText);
console.log("baseSeen", baseSeen, "codeSum", codeSum);
console.log("allHandled", ok + validation + timeout + business + genericApp + plain + raw === 30);
