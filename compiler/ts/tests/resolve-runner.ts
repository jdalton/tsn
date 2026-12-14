import { readFileSync } from "node:fs";
import process from "node:process";
import { builtinName, dynNotFound, handles, isJsName, isTextName, isTsName, requireKey, resolveTsRelative, scriptKindOf } from "../npm.ts";
import { Cached, OsFs, cjsMissing, esmMissingFile, esmMissingPackage, format, isPathSpec, normalize, parentPath, resolve } from "../resolve.ts";
import type { Kind, Resolution } from "../resolve.ts";

class CountingFs extends OsFs {
  reads = 0;

  override isFile(path: string): boolean {
    this.reads++;
    return super.isFile(path);
  }
}

function optional(value: string | undefined): string {
  return value === undefined ? "none" : "some\t" + value;
}

function resolution(result: Resolution): string {
  return result.ok ? "ok\t" + result.path : "error\t" + result.error;
}

function runCases(cases: string, root: string, repo: string): void {
  const fs = new OsFs();
  const counted = new CountingFs();
  const cache = new Cached(counted);
  for (const line of cases.split("\n")) {
    if (line === "") continue;
    const fields = line.split("\t");
    if (fields.length !== 5) throw new Error("Invalid case: " + line);
    const id = fields[0];
    const op = fields[1];
    const base = fields[2].split("$ROOT").join(root).split("$REPO").join(repo);
    const spec = fields[3].split("$ROOT").join(root).split("$REPO").join(repo);
    const kind: Kind = fields[4] === "require" ? "require" : "import";
    let result: string;
    switch (op) {
      case "resolve": result = resolution(resolve(fs, base, spec, kind)); break;
      case "cached": {
        const before = counted.reads;
        const found = cache.resolve(base, spec, kind);
        result = (counted.reads > before ? "1\t" : "0\t") + resolution(found);
        break;
      }
      case "format": {
        let count = 0;
        const value = format(fs, base, () => {
          count++;
          return fields[4] === "esm";
        });
        result = value + "\t" + count;
        break;
      }
      case "missing-file": result = optional(esmMissingFile(fs, base, spec)); break;
      case "missing-package": result = optional(esmMissingPackage(fs, base, spec)); break;
      case "missing-require": result = String(cjsMissing(fs, base, spec)); break;
      case "path-spec": result = String(isPathSpec(spec)); break;
      case "normalize": result = normalize(base); break;
      case "parent": result = optional(parentPath(base)); break;
      case "handles": result = String(handles(fs, base, spec)); break;
      case "builtin": result = optional(builtinName(spec)); break;
      case "dyn-missing": {
        const missing = dynNotFound(fs, base, spec);
        result = missing === undefined ? "none" : missing.kind + "\t" + missing.name;
        break;
      }
      case "ts-relative": result = optional(resolveTsRelative(fs, base, spec)); break;
      case "names": result = [String(isJsName(base)), String(isTsName(base)), String(isTextName(base)), scriptKindOf(base)].join("\t"); break;
      case "require-key": result = requireKey(spec); break;
      default: throw new Error("Unknown operation: " + op);
    }
    process.stdout.write(id + "\t" + result + "\n");
  }
}

runCases(readFileSync(process.argv[2], "utf8"), process.argv[3], process.argv[4]);
