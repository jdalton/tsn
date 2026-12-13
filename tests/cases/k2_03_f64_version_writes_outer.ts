// K2: writing an outer integer variable (g = v) inside the F64 version of a function that has an integer version: the F64 version's parameter is double, so it must be found and converted (regress_70 failed to compile)
let g = 5;
let h = 0;
function setG(v: number): number { g = v; return v; }
function setH(v: number): number { h = v; return v * 2; }
console.log(setG(9), g);
console.log(setG(3), g);
const f = setG;
console.log(f(4), g);
console.log(setH(1), setH(2.5), h);
const k = [setH][0];
console.log(k(7), h);
