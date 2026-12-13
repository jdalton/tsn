// The gate type-checks against @types/node 24, where this already passed; checked by hand against 25.5.0 (refused before this fix).
import path from "node:path";
import os from "node:os";
const files: readonly string[] = [".mcp.json", path.join(".slock", "claude.json"), path.join(".gemini", "settings.json")];
console.log(files.join(","), path.basename("/a/b/c.txt", ".txt"), path.sep, typeof os.EOL);
