// docs/bugs.md (w-dnet): writing ErrnoException's fields through `new Error(m) as NodeJS.ErrnoException` stored past the Error struct
// (memory-unsafe). Now: a real ErrnoException is written normally (checked); a plain Error throws TsnUnsupportedError, which no suite can compare with
// Node's output (Node adds the property).
import * as fs from "node:fs";
try { fs.readFileSync("/nonexistent/x"); } catch (e) {
  const er = e as NodeJS.ErrnoException;
  er.code = "MINE";
  console.log(er.code);
}
