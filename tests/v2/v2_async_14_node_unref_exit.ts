// an unref'd timer still pending when a child process's work ends: the program exits (the exit hook's 'beforeExit'
// loop counted unref'd timers as work and spun).
// `obj?.on?.("data", f)`: an optional call of a built-in method on an optional receiver (`child.stdout?.on?.("data", onStdout)`). Also a string[] stdio option (lib child_process reads it as a readonly unknown[] view).
import { spawn } from "node:child_process";

function main(): void {
	const child = spawn("sh", ["-c", "printf 'hi\\n'; printf 'err\\n' 1>&2"], { stdio: ["pipe", "pipe", "pipe"] });
	let out = "";
	let err = "";
	const onStdout = (chunk: Buffer) => {
		out += chunk.toString();
	};
	child.stdout?.on?.("data", onStdout);
	child.stderr?.on?.("data", (chunk: Buffer) => {
		err += chunk.toString();
	});
	child.stdin?.on?.("error", () => {});
	const t = setTimeout(() => {}, 3000);
	t.unref?.();
	child.on("close", (code) => console.log("closed", code, JSON.stringify(out), JSON.stringify(err)));
}
main();
