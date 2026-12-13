// Every call of `use` written by name passes a Plain, but the module namespace escapes as a value, so `use` is also reached
// through an object member call that the call graph does not see: its parameter must not be proven to be a Plain.
export interface Greeter { greet(who: string): string; }
export class Plain implements Greeter { greet(who: string) { return "hello " + who; } }
export class Loud implements Greeter { tag = "!"; greet(who: string) { return "HELLO " + who.toUpperCase() + this.tag; } }
export function use(g: Greeter): string { return g.greet("x"); }
