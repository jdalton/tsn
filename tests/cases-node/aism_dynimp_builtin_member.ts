// pi's auth/oauth/openai-codex.ts: a built-in module loaded with a literal import() and one export read off the namespace
// (`import("node:crypto").then((m) => { _randomBytes = m.randomBytes; })`). m's type is the whole @types/node module.
let _randomBytes: typeof import("node:crypto").randomBytes | null = null;
if (typeof process !== "undefined" && (process.versions?.node || process.versions?.bun)) {
	import("node:crypto").then((m) => {
		_randomBytes = m.randomBytes;
	});
}
let _join: typeof import("node:path").join | null = null;
import("node:path").then((p) => {
	_join = p.join;
	console.log("then", p.sep, typeof p.basename);
});
setTimeout(() => {
	console.log(_randomBytes !== null, _randomBytes ? _randomBytes(8).toString("hex").length : -1);
	console.log(_join !== null, typeof _join);
}, 20);
