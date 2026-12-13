import dep from "dep";
import { up } from "updep";
import { which } from "condpkg";
export default function run(n) { return dep * n + up(n); }
export function describe() { return "dep=" + dep + " which=" + which; }
