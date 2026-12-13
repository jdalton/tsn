function detect(): string {
  if (Object.prototype.toString.call(typeof (globalThis as any).process !== 'undefined' ? (globalThis as any).process : 0) === '[object process]') {
    return 'node';
  }
  return 'unknown';
}
console.log(detect());
console.log(typeof ((globalThis as any).process?.version ?? 'unknown'));
console.log((globalThis as any).process.platform ?? 'unknown');
