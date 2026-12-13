// Testing JSON inside generic functions: deep copy, typed output, applied to numbers, strings, arrays, interface objects, and dictionaries respectively.
function clone<T>(x: T): T {
  return JSON.parse(JSON.stringify(x)) as T;
}

function encode<T>(x: T): string {
  return JSON.stringify(x);
}

function roundTrips<T>(x: T): boolean {
  return JSON.stringify(clone(x)) === JSON.stringify(x);
}

interface Pt { x: number; y: number }
interface Team { name: string; members: string[]; lead: Pt }

const n = clone(42);
const s = clone("text");
const b = clone(true);
console.log(n + 1, s + "!", b ? 1 : 0);

const nums = clone([1, 2, 3]);
nums.push(4);
console.log(nums.length, nums.join(","));

const pt: Pt = { x: 1, y: 2 };
const pt2 = clone(pt);
console.log(pt2.x + pt2.y, encode(pt2), encode(pt));

const team: Team = { name: "core", members: ["a", "b"], lead: pt };
const team2 = clone(team);
team2.members.push("c");
team2.name = "copy";
console.log(team.members.length, team2.members.length, team.name, team2.name, team2.lead.x);
console.log(encode(team), encode(team2));

const rec: Record<string, number> = { a: 1 };
const rec2 = clone(rec);
rec2["b"] = 2;
console.log(encode(rec), encode(rec2));

const pts: Pt[] = [{ x: 0, y: 0 }, { x: 3, y: 4 }];
const pts2 = clone(pts);
console.log(pts2.length, pts2[1].x * pts2[1].y, encode(pts2));

console.log(roundTrips(1.5), roundTrips("s"), roundTrips([1, 2]), roundTrips(pt), roundTrips(team), roundTrips(rec), roundTrips(pts), roundTrips([["a"], ["b", "c"]]));
console.log(encode(1), encode("q\"q"), encode([true, false]), encode([null, 1] as (number | null)[]));

function pretty<T>(x: T, indent: number): string {
  return JSON.stringify(x, null, indent);
}
console.log(pretty(team, 1));
console.log(pretty([1, 2], 0), pretty("s", 4));
