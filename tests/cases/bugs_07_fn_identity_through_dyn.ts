// docs/bugs.md (w-yaml): a function value passed through an optional field / dynamic value must stay === to the original.
type Visitor = { Map?: (k: number) => string; Seq?: (k: number) => string };
const mapFn = (k: number) => "m" + k;
const vis: Visitor = { Map: mapFn };
const anyv: any = vis;
console.log(vis.Map === mapFn, anyv.Map === mapFn, anyv.Seq === undefined);
function same(b: Visitor, value: unknown) { return b.Map === value; }
console.log(same(vis, mapFn), same(vis, (k: number) => ""));
