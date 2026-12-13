// Generic methods on an interface (an unconstrained T erases to a dynamic value), generic functions used as values, an arrow function returning undefined placed into a slot returning a nullable value, a?.m() going through an interface (pi's telemetry/noop.ts)
interface Metrics { count(): number; }
interface Propagation {
  inject(ctx: Context): string | undefined;
  extract(carrier: string | undefined): Context;
}
interface Context {
  readonly metrics?: Metrics;
  readonly propagation?: Propagation;
  startSpan<T>(name: string, callback: (span: Span) => T): T;
}
interface Span extends Context {
  addEvent(name: string): void;
}
const METRICS: Metrics = Object.freeze({ count: () => 7 });
const PROP: Propagation = Object.freeze({
  inject: () => undefined,
  extract: () => NOOP_CONTEXT,
});
function startNoopSpan<T>(_name: string, callback: (span: Span) => T): T {
  return callback(noopSpan);
}
const noopSpan: Span = {
  metrics: METRICS,
  propagation: PROP,
  startSpan: startNoopSpan,
  addEvent: () => {},
};
Object.freeze(noopSpan);
export const NOOP_CONTEXT: Span = noopSpan;
console.log(NOOP_CONTEXT.metrics?.count());
console.log(PROP.extract(undefined) === noopSpan, PROP.inject(noopSpan));
console.log(noopSpan.startSpan("x", (s) => s.metrics?.count() ?? 0));
