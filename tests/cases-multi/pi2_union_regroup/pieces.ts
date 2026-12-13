// The union's object types are grouped together in this file; another file then writes them together with other types into a larger union (the grouping changes partway).
export type InsertSource = { refs: number[] };
export type BasePiece = { kind: "base"; start: number; length: number };
export type InsertPiece = { kind: "insert"; source: InsertSource; start: number; length: number };
export type Piece = BasePiece | InsertPiece;
export type PieceNode = { piece: Piece; left: PieceNode | undefined };
export function makeNode(piece: Piece): PieceNode {
  return { piece, left: undefined };
}
export function total(n: PieceNode | undefined): number {
  return n === undefined ? 0 : n.piece.length + total(n.left);
}
export class Tree {
  root: PieceNode | undefined = undefined;
  add(p: Piece): void {
    const n = makeNode(p);
    n.left = this.root;
    this.root = n;
  }
}
