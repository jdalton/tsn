// expect-error: error[TSN2014]: objects with methods are not supported yet: { side: number; area(): number; }
// convtab cell Obj -> Iface: a struct whose type has method shorthand (`area() { ... }`) has no layout (the methods live on the
// object in JS). The struct-with-a-function-valued-field variant does convert (tests/cases/convtab_p_obj_iface.ts: method call
// and field write through the interface view); this one is refused explicitly.
interface Shape { area(): number }
const sq = { side: 3, area() { return this.side * this.side; } };
function show(s: Shape): number { return s.area(); }
console.log(show(sq));
sq.side = 4;
console.log(show(sq));
