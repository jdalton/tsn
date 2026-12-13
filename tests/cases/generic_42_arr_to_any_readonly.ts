// An array with a fixed element type passed to a read-only any[] parameter that is not retained (validateMSMPoints from @noble/curves).
class Pt {
  x: number;
  constructor(x: number) { this.x = x; }
  ok(): boolean { return this.x >= 0; }
}
function validate(points: any[], c: any): void {
  if (!Array.isArray(points)) throw new Error('array expected');
  points.forEach((p, i) => {
    if (!(p instanceof c)) throw new Error('invalid point at index ' + i);
  });
}
function count(points: any[]): number {
  let n = 0;
  for (const p of points) if (p.ok()) n++;
  return n;
}
function normalize(c: any, pts: Pt[]): Pt[] {
  validate(pts, c);
  return pts.map((p) => new Pt(p.x * 2));
}
const ps = [new Pt(1), new Pt(-2), new Pt(3)];
console.log(normalize(Pt, ps).map((p) => p.x).join(','));
console.log(count(ps));
class Other {}
try { validate(ps, Other); } catch (e) { console.log((e as Error).message); }
