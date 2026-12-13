// An interface whose method returns a Pick of a built-in class (fs.Stats) with methods among the picked keys, implemented by arrows
// A dictionary of functions read into a const that is tested before the call (`const r = D[k]; r ? r(x) : null`): a missing key stores
import { statSync, readdirSync, readFileSync, writeFileSync, mkdirSync, type Stats, type Dirent } from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

interface Fs {
	statSync(target: string): Pick<Stats, "size" | "isFile" | "isDirectory">;
	readFileSync(target: string): Buffer;
	readdirSync(target: string): Dirent[];
}

const NODE_FS: Fs = {
	statSync: (target) => statSync(target),
	readFileSync: (target) => readFileSync(target),
	readdirSync: (target) => readdirSync(target, { withFileTypes: true }),
};

const RESOLVERS: Readonly<Record<string, (n: number) => string[] | null>> = {
	a: (n) => (n > 0 ? ["a" + n] : null),
	b: (n) => [String(n * 2)],
};

function main(): void {
	const dir = path.join(os.tmpdir(), "tsn-node42-" + process.pid);
	mkdirSync(dir, { recursive: true });
	const f = path.join(dir, "x.txt");
	writeFileSync(f, "hello");
	const st = NODE_FS.statSync(f);
	console.log(st.size, st.isFile(), st.isDirectory());
	console.log(NODE_FS.readFileSync(f).toString());
	console.log(NODE_FS.readdirSync(dir).map((d) => d.name).join(","));
	for (const k of ["a", "b", "c"]) {
		const r = RESOLVERS[k];
		console.log(k, r ? JSON.stringify(r(k === "a" ? 0 : 3)) : "none");
	}
}
main();
