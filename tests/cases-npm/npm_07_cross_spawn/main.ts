// cross-spawn's default export can be called directly and also has properties (.sync): in the stub, export default is a function, and the property maps to default_sync
import crossSpawn from "cross-spawn";

const r = crossSpawn.sync("echo", ["hello", "world"], { encoding: "utf8" });
console.log(r.status, JSON.stringify(r.stdout));
const r2 = crossSpawn.sync("sh", ["-c", "echo err >&2; exit 4"], { encoding: "utf8" });
console.log(r2.status, JSON.stringify(r2.stderr));

const child = crossSpawn("sh", ["-c", "echo async; exit 3"], { stdio: ["ignore", "pipe", "pipe"] });
let out = "";
child.stdout!.on("data", (d: Buffer) => {
  out += d.toString();
});
child.on("close", (code: number | null) => {
  console.log("close", code, JSON.stringify(out));
});
