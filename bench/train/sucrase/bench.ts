// sucrase: compile generated TypeScript + JSX modules to JavaScript (types stripped, JSX to calls, ES modules to CommonJS),
// with several transform sets and options.
import { transform, getVersion } from "sucrase";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
let uid = 0;
function id(): string { return word() + "_" + (uid++); }
function comp(): string {
  const n = id(), p = id();
  return "interface " + p + "Props<T = unknown> { items: T[]; title?: string; onPick(item: T, index: number): void; mode: \"" + word() + "\" | \"" + word() + "\" }\n" +
    "export function " + n.toUpperCase() + "<T extends { id: number }>({ items, title = \"" + word() + "\", onPick, mode }: " + p + "Props<T>): JSX.Element {\n" +
    "  const [sel, setSel] = useState<number | null>(null);\n  const sorted = useMemo(() => [...items].sort((a, b) => a.id - b.id), [items]) as readonly T[];\n" +
    "  const label = (x: T): string => `${title}: ${x.id satisfies number} ${mode as string}`;\n" +
    "  return (\n    <section className={styles." + word() + "} data-mode={mode} {...rest}>\n      <h2>{title ?? <em>none</em>}</h2>\n      {sorted.map((it, i) => (\n        <Row key={it.id} active={sel === i} onClick={() => { setSel(i); onPick(it, i); }}>{label(it)} &middot; {i! + " + rnd(9) + "}</Row>\n      ))}\n      <></>\n    </section>\n  );\n}\n";
}
function mod(): string {
  let s = "import React, { useState, useMemo, type FC } from \"react\";\nimport type { " + id() + " } from \"./types\";\nimport * as styles from \"./" + word() + ".css\";\nimport { rest, Row } from \"./" + word() + "\";\n\n";
  s += "export enum " + id() + " { A = " + rnd(9) + ", B, C = \"c\" }\nconst enum " + id() + " { X, Y }\nexport type " + id() + "<K extends string> = { [P in K]: P extends `on${infer E}` ? E : never };\ndeclare const " + id() + ": unique symbol;\n";
  s += "abstract class " + id() + "<T> implements Iterable<T> {\n  private readonly items: T[] = [];\n  protected static count = 0;\n  declare ghost: string;\n  constructor(public name: string, private n?: number) { " + "}\n  abstract size(): number;\n  *[Symbol.iterator](): Iterator<T> { yield* this.items; }\n  get first(): T | undefined { return this.items[0]!; }\n  add = (x: T): this => { this.items.push(x as T); return this; };\n}\n";
  for (let i = 0; i < 6; i++) s += comp();
  s += "export default async function " + id() + "(x: unknown): Promise<void> {\n  if (typeof x === \"object\" && x !== null && \"id\" in x) { const y = x as { id?: number }; console.log(y?.id ?? -1, y.id ||= " + rnd(9) + "); }\n  for await (const c of (x as AsyncIterable<number>)) void c;\n}\nexport { " + id() + " as renamed } from \"./other\";\nexport * from \"./all\";\n";
  return s;
}
let h = 69, bytes = 0, inb = 0;
for (let i = 0; i < 80; i++) {
  const src = mod(); inb += src.length;
  const a = transform(src, { transforms: ["typescript", "jsx"], production: i % 2 == 0, jsxRuntime: i % 3 == 0 ? "automatic" : "classic", filePath: "m" + i + ".tsx" }).code;
  const b = transform(src, { transforms: ["typescript", "jsx", "imports"], jsxPragma: "h", jsxFragmentPragma: "Frag", enableLegacyTypeScriptModuleInterop: i % 2 == 1, keepUnusedImports: i % 4 == 0 }).code;
  const c = transform(src, { transforms: ["typescript", "jsx"], disableESTransforms: true, preserveDynamicImport: true, sourceMapOptions: { compiledFilename: "m" + i + ".js" }, filePath: "m" + i + ".tsx" });
  bytes += a.length + b.length + c.code.length; h = hash(hash(hash(h, a), b), c.code + (c.sourceMap ? c.sourceMap.mappings.length : 0));
}
let errs = 0; for (const bad of ["const x: = 1;", "function (", "<div>"]) { try { transform(bad, { transforms: ["typescript", "jsx"] }); } catch (e: any) { errs++; h = hash(h, String(e.message).split("\n")[0]); } }
console.log("in", inb, "out", bytes, "errs", errs, "hash", h, typeof getVersion());
