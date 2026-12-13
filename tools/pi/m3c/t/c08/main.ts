// performance.now() with both the DOM library and @types/node declaring the global (its declared type is the DOM Performance).
const t0 = performance.now();
const started: { monotonicTime: number } | undefined = t0 > 0 ? { monotonicTime: t0 } : undefined;
const timeout = 1000;
const remaining = started ? timeout - (performance.now() - started.monotonicTime) : timeout;
console.log(typeof t0, remaining > 0 && remaining <= 1000, typeof performance.timeOrigin);
interface X509 {
  remainingTimeout(o: object, t: number): number | undefined;
}
class Client {
  x509: X509 | undefined;
  async go(timeout: number): Promise<boolean> {
    let started: { wallTime: number; monotonicTime: number } | undefined;
    if (timeout > 10) started = { wallTime: Date.now(), monotonicTime: performance.now() };
    const x509Authentication = this.x509;
    const remainingTimeout =
      x509Authentication?.remainingTimeout({}, timeout) ??
      (started ? timeout - (performance.now() - started.monotonicTime) : timeout);
    return remainingTimeout > 0;
  }
}
new Client().go(100).then((v) => console.log(v));
