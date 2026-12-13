// expect-error: util.promisify
// tsn-types: node
// A const holding promisify(execFile) that is also passed as a value: not only called, so it stays refused explicitly.
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const runners = [execFileAsync];
void runners[0]("echo", ["x"]).then((r) => console.log(r.stdout));
