// doctrine + comment-parser: parse generated JSDoc comments (typed parameters, optional / default / rest, unions, generics,
// record types, returns, throws, examples) into tags and type trees, and print types and blocks back.
import doctrineNs from "doctrine";
import { parse as cparse, stringify as cstringify, transforms } from "comment-parser";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const doctrine: any = (doctrineNs as any).default ?? doctrineNs;
const types = ["string", "number", "boolean", "Array<string>", "Object.<string, number>", "?Foo", "!Bar", "string|number|null", "function(string, ...number): boolean", "{a: number, b: (string|undefined)}", "Promise<Array<{id: number}>>", "*", "string[]", "Map<string, Set<number>>", "[number, string]", "module:foo/bar.Baz", "number="];
function comment(): string { let s = "/**\n * " + word() + " " + word() + " " + word() + ".\n * " + word() + " {@link " + word() + "} more text\n *\n"; const n = 1 + rnd(5); for (let i = 0; i < n; i++) { const t = types[rnd(types.length)]; s += " * @param {" + (rnd(6) == 0 ? "..." : "") + t + "} " + (rnd(4) == 0 ? "[" + word() + i + (rnd(2) ? "=" + rnd(9) : "") + "]" : rnd(5) == 0 ? "opts." + word() + i : word() + i) + " - " + word() + " " + word() + (rnd(4) == 0 ? "\n *   continued " + word() : "") + "\n"; } if (rnd(2)) s += " * @returns {" + types[rnd(types.length)] + "} " + word() + "\n"; if (rnd(3) == 0) s += " * @throws {TypeError} when " + word() + "\n"; if (rnd(4) == 0) s += " * @example\n *   const x = " + word() + "(1, 2);\n *   // => " + rnd(9) + "\n"; if (rnd(4) == 0) s += " * @deprecated since " + rnd(9) + "." + rnd(9) + "\n * @see " + word() + "\n"; if (rnd(5) == 0) s += " * @template T, U\n * @typedef {Object} " + word() + "\n * @property {T} " + word() + "\n"; return s + " * @" + ["public", "private", "async", "static"][rnd(4)] + "\n */"; }
function tcount(t: any): number { if (!t || typeof t != "object") return 0; let c = 1; for (const k in t) { const v = t[k]; if (Array.isArray(v)) for (const x of v) c += tcount(x); else if (v && typeof v == "object") c += tcount(v); } return c; }
let h = 187, tags = 0, tnodes = 0, bytes = 0;
const align = transforms.flow(transforms.align(), transforms.indent(2));
for (let i = 0; i < 6000; i++) {
  const c = comment(), d = doctrine.parse(c, { unwrap: true, sloppy: true, recoverable: true, lineNumbers: i % 2 == 0, range: i % 3 == 0 });
  tags += d.tags.length; let s = d.description.length + ":"; for (const t of d.tags) { tnodes += tcount(t.type); s += t.title + "," + (t.name ?? "") + "," + (t.type ? doctrine.type.stringify(t.type, { compact: i % 2 == 0 }) : "") + ";"; }
  const ty = types[i % types.length], pt = ty.endsWith("=") ? doctrine.parseParamType(ty) : doctrine.parseType(ty); s += pt.type + tcount(pt);
  const blocks = cparse(c, { spacing: i % 2 ? "preserve" : "compact" }), b = blocks[0]; s += "|" + b.tags.map((t: any) => t.tag + ":" + t.name + ":" + t.type + ":" + (t.optional ? "o" : "") + (t.default ?? "") + ":" + t.description.length).join(";") + "|" + b.problems.length; const out = cstringify(align(b)); bytes += out.length;
  h = hash(h, s + out);
}
console.log("tags", tags, "type nodes", tnodes, "bytes", bytes, "hash", h);
