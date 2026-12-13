// JSON.stringify of a fresh object literal whose shape is shared with a copy of a wider object elsewhere (pi's source-info.ts:
// `getSourcePackageKey(sourceInfo)` copies a SourceInfo into { source, scope }, and stringifies a new { source, scope } literal).
// Only fresh literals reach that encoder, so the copy never shows in JSON.
type Scope = "user" | "project" | "temporary";
interface SourceInfo { path: string; source: string; scope: Scope; origin: string; baseDir?: string; }
interface Identity { source: string; scope: Scope; }
function keyOf(identity: Identity): string {
  return JSON.stringify({ source: identity.source, scope: identity.scope });
}
const infos: SourceInfo[] = [
  { path: "/a/ext.ts", source: "npm:foo", scope: "user", origin: "package", baseDir: "/a" },
  { path: "/b/ext.ts", source: "git:bar", scope: "project", origin: "top-level" },
];
const seen = new Set<string>();
for (const info of infos) {
  const k = keyOf(info);
  seen.add(k);
  console.log(k, info.path);
}
console.log(seen.size, keyOf({ source: "x", scope: "temporary" }));
