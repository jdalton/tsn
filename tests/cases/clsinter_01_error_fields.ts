// Class & an object type that only narrows existing fields on the class (pi chord's ChordError): at runtime it is an instance of that class
const REASONS = { invalid: ["args", "params"], gone: [], aborted: [] } as const;
type Code = keyof typeof REASONS;
type Reason<C extends Code = Code> = (typeof REASONS)[C][number];
type Fields<C extends Code> = { readonly code: C; readonly message: string; readonly details?: string } &
  (C extends "invalid" ? { readonly reason: Reason<C> } : { readonly reason?: undefined });
type Json = { [C in Code]: Fields<C> }[Code];
class ErrClass extends Error {
  readonly code: Code;
  readonly reason: Reason | undefined;
  readonly details: string | undefined;
  constructor(init: Json) {
    super(init.message);
    this.name = "ChordError";
    this.code = init.code;
    this.reason = init.reason;
    this.details = init.details;
  }
  describe(): string { return `${this.code}/${this.reason ?? "-"}: ${this.message}`; }
}
type ChordError = ErrClass & Json;
const ChordError = ErrClass as new (init: Json) => ChordError;
function invalid(reason: Reason<"invalid">, message: string): ChordError {
  return new ChordError({ code: "invalid", reason, message });
}
function check(e: ChordError): string {
  if (e.code === "invalid") return "invalid because " + e.reason;
  return "other " + e.code;
}
const a = invalid("args", "bad args");
const b: ChordError = new ChordError({ code: "gone", message: "gone away", details: "x" });
console.log(a.describe(), "|", b.describe(), "|", check(a), "|", check(b), a instanceof Error, b.details, a.name);
try { throw a; } catch (e) { if (e instanceof ErrClass) console.log("caught", e.message, e.code); }
