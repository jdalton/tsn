// A program that may read a built-in method by a name only known at run time keeps every method (src/strip_scan.rs):
// here a string-typed key on a string, an array and a number.
const parts = ["tr", "im", "End", "pad", "Start", "to", "Fixed", "rev", "erse"];
const s = "  ab  ";
const m1: string = parts[0] + parts[1] + parts[2];
const m2: string = parts[3] + parts[4];
const m3: string = parts[5] + parts[6];
const m4: string = parts[7] + parts[8];
console.log(JSON.stringify((s as any)[m1]()), (s as any)[m2](8, "*"), (1.005 as any)[m3](1), ([1, 2, 3] as any)[m4]());
console.log(typeof (Object as any)["get" + "OwnPropertyNames"], typeof ([] as any)["flat" + "Map"]);
