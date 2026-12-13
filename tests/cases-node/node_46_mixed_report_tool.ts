// Integration test: the skeleton of a small CLI tool. Read environment variables and arguments to decide the output directory, generate a report file, then write the summary to stdout.
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

function outputDir(): string {
  const fromEnv = process.env.TSN_TEST_REPORT_DIR;
  if (fromEnv !== undefined && fromEnv.length > 0) return path.resolve(fromEnv);
  const args = process.argv.slice(2);
  if (args.length > 0) return path.resolve(args[0]);
  return fs.mkdtempSync(path.join(os.tmpdir(), "tsn-node-46-"));
}

const dir = outputDir();
const sections = ["summary", "details", "appendix"];
let written = 0;
for (let i = 0; i < sections.length; i++) {
  const file = path.format({ dir: dir, name: String(i + 1).padStart(2, "0") + "-" + sections[i], ext: ".txt" });
  let body = "# " + sections[i].toUpperCase() + os.EOL;
  for (let line = 0; line < i + 2; line++) body += "line " + line + " of " + sections[i] + os.EOL;
  fs.writeFileSync(file, body);
  written += body.length;
}
const index = fs.readdirSync(dir);
process.stdout.write("wrote " + index.length + " files, " + written + " chars" + os.EOL);
for (const name of index) {
  const p = path.parse(path.join(dir, name));
  const first = fs.readFileSync(path.join(dir, name), "utf8").split(os.EOL)[0];
  process.stdout.write(p.name + " (" + p.ext + ") " + first + os.EOL);
}
console.log(path.isAbsolute(dir), process.platform === os.platform());
fs.rmSync(dir, { recursive: true });
if (fs.existsSync(dir)) process.exitCode = 1;
