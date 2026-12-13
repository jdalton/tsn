// Platform detection through the global object viewed as any (openai's detect-platform.ts): Object.prototype.toString of the global
// process is "[object process]" (its toStringTag), also when a condition known at compile time selects it.
function detect(): string {
  if (Object.prototype.toString.call(typeof (globalThis as any).process !== 'undefined' ? (globalThis as any).process : 0) === '[object process]') {
    return 'node';
  }
  return 'unknown';
}
console.log(detect());
console.log(Object.prototype.toString.call(typeof (globalThis as any).process === 'object' ? (globalThis as any).process : null));
console.log(typeof ((globalThis as any).process?.version ?? 'unknown'));
console.log((globalThis as any).process.platform ?? 'unknown');
