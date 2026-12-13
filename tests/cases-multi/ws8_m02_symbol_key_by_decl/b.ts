export const kState = Symbol("b.state");
export class B {
  [kState] = "B-state";
}
