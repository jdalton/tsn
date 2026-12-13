// Test wrapping file operations in a class: a small key-value store that saves each key as a file.
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
const root = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-node-40-"));

class FileStore {
  private dir: string;
  private writes: number;
  constructor(dir: string) {
    this.dir = dir;
    this.writes = 0;
    fs.mkdirSync(dir, { recursive: true });
  }
  private fileFor(key: string): string {
    return path.join(this.dir, key + ".val");
  }
  set(key: string, value: string): void {
    fs.writeFileSync(this.fileFor(key), value);
    this.writes++;
  }
  get(key: string): string | undefined {
    const f = this.fileFor(key);
    if (!fs.existsSync(f)) return undefined;
    return fs.readFileSync(f, "utf8");
  }
  delete(key: string): boolean {
    const f = this.fileFor(key);
    if (!fs.existsSync(f)) return false;
    fs.unlinkSync(f);
    return true;
  }
  keys(): string[] {
    const out: string[] = [];
    for (const n of fs.readdirSync(this.dir)) {
      if (n.endsWith(".val")) out.push(path.basename(n, ".val"));
    }
    return out;
  }
  get writeCount(): number {
    return this.writes;
  }
}

const store = new FileStore(path.join(root, "db", "main"));
store.set("alpha", "1");
store.set("beta", "two");
store.set("gamma", "");
store.set("alpha", "one, again");
console.log(store.keys().join(","), store.writeCount);
console.log(store.get("alpha"), store.get("beta"), store.get("gamma") === "", store.get("delta") === undefined);
console.log(store.delete("beta"), store.delete("beta"), store.keys().length);
const other = new FileStore(path.join(root, "db", "main"));
console.log(other.get("alpha") ?? "missing", other.keys().join(","), other.writeCount);
fs.rmSync(root, { recursive: true });
