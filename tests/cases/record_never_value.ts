// A dictionary whose value type is never (pi-telemetry's ExactTelemetryAttributes<Record<string, never>, ...>) can hold no entry: always empty.
type Exact<Expected, Actual extends Expected> = Actual & Record<Exclude<keyof Actual, keyof Expected>, never>;
function addEvent(name: string, attributes?: Exact<Record<string, never>, Record<string, never>>): void {
  console.log(name, attributes === undefined ? "none" : Object.keys(attributes).length);
}
addEvent("a");
addEvent("b", {});
const none: Record<string, never> = {};
console.log(Object.keys(none).length, JSON.stringify(none));
