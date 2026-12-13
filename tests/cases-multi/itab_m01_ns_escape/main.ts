import * as ns from "./lib.ts";
import { Plain, Loud } from "./lib.ts";
interface Api { use(g: ns.Greeter): string; }
function run(o: Api): string { return o.use(new Loud()); }
console.log(ns.use(new Plain()));
console.log(run(ns));
