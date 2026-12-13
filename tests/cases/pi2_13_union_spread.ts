// A union-typed object spread into a literal, overwriting a field present in all variants: the kind and key order follow the source
type BasePiece = { kind: "base"; start: number; step: number; length: number };
type InsertPiece = { kind: "insert"; start: number; step: number; length: number; values: string[] };
type Piece = BasePiece | InsertPiece;
function split(p: Piece, offset: number): [Piece, Piece] {
	const first = { ...p, length: offset };
	const second = { ...p, start: p.start + p.step * offset, length: p.length - offset };
	return [first, second];
}
const pieces: Piece[] = [
	{ kind: "base", start: 10, step: 1, length: 5 },
	{ kind: "insert", start: 0, step: 2, length: 4, values: ["a", "b"] },
];
for (const p of pieces) {
	const [a, b] = split(p, 2);
	console.log(JSON.stringify(a), JSON.stringify(b), a.kind, b.kind === p.kind);
	b.length = 99;
	console.log(p.length, b.length, a !== p);
	if (a.kind === "insert" && p.kind === "insert") console.log(a.values === p.values, a.values.length);
}
const moved = pieces.map((p) => ({ ...p, start: p.start + 100 }));
for (const m of moved) console.log("values" in m, m.kind, m.start, JSON.stringify(m));
