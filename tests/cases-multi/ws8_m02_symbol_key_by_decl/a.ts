// A symbol constant with the same local name as one in b.ts: a different key.
export const kState = Symbol("a.state");
export class A {
  [kState] = "A-state";
}
