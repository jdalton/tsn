import { createRequire } from "node:module";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "reqjson-")));
fs.mkdirSync(dir + "/sub/pkg", { recursive: true });
fs.writeFileSync(dir + "/package.json", '﻿{"version":"1.2.3","a":[1,{"b":null}]}');
fs.writeFileSync(dir + "/sub/pkg/package.json", '{"main":"data.json"}');
fs.writeFileSync(dir + "/sub/pkg/data.json", "[1,2]");
fs.writeFileSync(dir + "/sub/bad.json", '{"x":}');
const load = (from: string, id: any): void => {
  try {
    console.log(id, createRequire(from)(id));
  } catch (e: any) {
    console.log(id, e.name, e.code, String(e.message).replaceAll(dir, "DIR"), e.requireStack?.map((x: string) => x.replace(dir, "DIR")));
  }
};
const from = "file://" + dir + "/sub/x.js";
for (const id of ["../package.json", "../package", "./pkg", "./missing.json", "../../package-none.json", "no-such-package", "./bad.json", "./bad.json", 5, "", dir + "/package.json"]) {
  const text = typeof id === "string" ? id : id;
  if (typeof text === "string" && text.startsWith("/")) console.log(createRequire(from)(text) === createRequire(dir + "/other.js")("./package.json"));
  else load(from, id);
}
const candidates = ["./nothing.json", "../package.json"];
for (const c of candidates) {
  try { console.log((createRequire(from)(c) as { version?: string }).version); break; } catch { console.log("next"); }
}
fs.rmSync(dir, { recursive: true });
// a built-in module named at run time
const viaRequire = (name: string, req: (id: string) => any = createRequire(import.meta.url)): any => req(name);
console.log(viaRequire("node:os").EOL === os.EOL, typeof viaRequire("path").join, viaRequire("fs") === viaRequire("node:fs"));
