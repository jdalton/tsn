// expect-error: Property 'keep' does not exist on type '{}'
// No contextual type: the parameter's type is the initializer's `{}`, which has no `keep` (tsc 7.0.2 reports TS2339 here).
function f({ keep } = {}) { console.log(keep); }
f();
