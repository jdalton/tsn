// The left side of `opts || {}` is always truthy; instanceof a class against a plain object/array/number is false (a pattern in @noble/curves)
class Point { x: number; constructor(x: number) { this.x = x; } }
interface Opts { lowS: boolean; tag: string }
function norm(o: Opts): Opts {
  const r = o || { lowS: false, tag: 'none' };
  return r;
}
function isPoint(v: Opts | number[]): boolean {
  if (Array.isArray(v)) return v instanceof Point;
  return v instanceof Point;
}
const o = norm({ lowS: true, tag: 'x' });
console.log(o.lowS, o.tag, isPoint(o), isPoint([1, 2]), new Point(2) instanceof Point);
