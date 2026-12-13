export {};
// Error.captureStackTrace on Error subclasses and plain objects (frameless stacks: Error.stackTraceLimit = 0)
class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    Error.captureStackTrace(this, HttpError);
  }
}
const e1 = new HttpError(500, "boom"); // a default limit: captured, never read
console.log(e1 instanceof HttpError, e1 instanceof Error, e1.status, e1.message, Object.keys(e1).join(","));
(Error as any).stackTraceLimit = 0;
const e2 = new HttpError(404, "missing");
console.log(e2.stack);
const o: { stack?: string; name?: string; message?: string } = { message: "plain" };
Error.captureStackTrace(o);
console.log(o.stack, Object.keys(o).join(","));
o.stack = "replaced";
console.log(o.stack);
try {
  Error.captureStackTrace(5 as any);
} catch (e) {
  console.log(String(e));
}
