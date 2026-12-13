// Feature probes through globalThis viewed as another type, as the openai SDK does at module top level and in its helpers:
// `(globalThis as any).X`, `const g = globalThis as typeof globalThis & {...}; typeof g.X === 'function'`.
const weakGlobals = globalThis as typeof globalThis & {
  WeakRef?: new <T extends object>(target: T) => { deref: () => T | undefined };
};
const hasWeakRef = typeof weakGlobals.WeakRef === "function";
function encoderBytes(): number {
  const encoder = new (globalThis as any).TextEncoder() as TextEncoder;
  return encoder.encode("hé").length;
}
function hasCrypto(): boolean {
  const crypto = (globalThis as any).crypto;
  return typeof crypto?.randomUUID === "function";
}
function reactNative(): boolean {
  return (globalThis as any).navigator !== undefined && (globalThis as any).navigator.product === "ReactNative";
}
function deno(): boolean {
  return typeof (globalThis as any).Deno !== "undefined";
}
console.log(typeof hasWeakRef, encoderBytes(), hasCrypto(), reactNative(), deno(), typeof (globalThis as any).DOMException);
console.log(typeof (globalThis as any).TextDecoder, typeof (globalThis as any).ReadableStream);
