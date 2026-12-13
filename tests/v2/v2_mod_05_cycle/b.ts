import { A, label, TABLE } from "./a.ts";
export const names = ["n1", "n2", "n3"];
export class B {
  owner(): string { return label + ":" + A.kind; }
}
export const useA = (): string => label + TABLE.x;
