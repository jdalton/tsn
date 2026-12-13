// typebox 1.3.27 Guard.IsConstructor: Function.prototype.toString.call(value) only for function values. Data never reaches it.
function IsFunction(value: unknown): value is Function {
  return typeof value === "function";
}
function IsConstructor(value: unknown): boolean {
  if (value === undefined || !IsFunction(value)) return false;
  const result = Function.prototype.toString.call(value);
  if (/^class\s/.test(result)) return true;
  if (/\[native code\]/.test(result)) return true;
  return false;
}
const data: unknown[] = [1, "s", null, undefined, { a: 1 }, [1, 2], true];
console.log(data.map((v) => (IsConstructor(v) ? "C" : "-")).join(""));
