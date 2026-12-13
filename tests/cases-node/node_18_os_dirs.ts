// Test os.homedir / os.tmpdir: pick the cache directory and temporary file name for an app (compare only properties, not machine-specific paths).
import * as os from "os";
import * as path from "path";

const home = os.homedir();
console.log(path.isAbsolute(home), home === process.env.HOME, home.length > 1);
const cache = path.join(home, ".cache", "tsn-test");
console.log(path.relative(home, cache), path.basename(cache), path.dirname(cache) === path.join(home, ".cache"));

const tmp = os.tmpdir();
console.log(path.isAbsolute(tmp), tmp.endsWith("/") === false || tmp === "/");
const expected = process.env.TMPDIR ?? "/tmp";
console.log(tmp === (expected.length > 1 && expected.endsWith("/") ? expected.slice(0, -1) : expected));
const scratch = path.join(tmp, "job-" + 42 + ".tmp");
console.log(path.basename(scratch), path.extname(scratch), path.dirname(scratch) === tmp);
