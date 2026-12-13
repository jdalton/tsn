// A computed-key write to the global object (predict_inh.rs prog_strs): any free name may be defined by it, so no name is
// taken as absent (v2_opt_140) and the probe below must call the function it defined.
const lib = { name: "lib", run: (x: number) => x * 2 };
const k = ["comp", "uted"].join("");
(globalThis as any)[k] = (o: typeof lib) => ((o.run = (x: number) => x * 4), "computed saw " + o.name);
declare const computed: any;
if (typeof computed === "function") console.log(computed(lib), lib.run(1));
declare const define: any;
if (typeof define === "function") define([], () => lib);
console.log(typeof define, lib.run(1));
const d2 = ["def", "ine"].join("");
(globalThis as any)[d2] = (deps: unknown[], f: () => typeof lib) => { f().run = (x: number) => x * 7; };
if (typeof define === "function") define([], () => lib);
console.log(typeof define, lib.run(1));
