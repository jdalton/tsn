// `{ x: T; y: T } & { Z?: never }` (@noble/curves' AffinePoint): an optional field that can only be undefined takes no space,
// so it is the same object as { x, y }
type AffinePoint<T> = { x: T; y: T } & { Z?: never };
function decode(b: number[]): { x: bigint; y: bigint } {
  return { x: BigInt(b[0]), y: BigInt(b[1]) };
}
function fromAffine(p: AffinePoint<bigint>): string {
  const { x, y } = p || {};
  return `(${x}, ${y}) Z=${p.Z}`;
}
const a = decode([3, 4]);
console.log(fromAffine(a), fromAffine({ x: 1n, y: 2n }));
const pts: AffinePoint<bigint>[] = [a, { x: 5n, y: 6n }];
console.log(pts.map((p) => p.x + p.y).join(' '));
