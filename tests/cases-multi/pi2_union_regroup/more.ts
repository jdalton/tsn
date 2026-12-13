import type { BasePiece, InsertPiece } from "./pieces.ts";
export type Hole = { kind: "hole"; length: number };
export type AnyPiece = BasePiece | InsertPiece | Hole;
export function describe(p: AnyPiece): string {
  return p.kind === "insert" ? `insert ${p.source.refs.join(",")}` : `${p.kind} ${p.length}`;
}
export function sameSource(x: AnyPiece, y: AnyPiece): boolean {
  return x.kind === "insert" && y.kind === "insert" && x.source === y.source;
}
