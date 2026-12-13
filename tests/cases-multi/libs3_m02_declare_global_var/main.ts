import "./pre.ts";
import { version, flagged } from "./lib.ts";
console.log(version(), __VERSION__, globalThis.__VERSION__.length, flagged())
