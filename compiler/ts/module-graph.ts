import { builtinName, isJsName, isTextName, isTsName } from "./npm.ts";
import { Cached, format, joinPath, type Fs } from "./resolve.ts";
import { runtimeTarget } from "./resolve-snapshot.ts";
import { NONE, type Snapshot, type Specifier } from "./snapshot.ts";

type TargetKind = "builtin" | "checker" | "esm" | "cjs" | "json" | "text" | "native-addon" | "unresolved" | "unknown-builtin";
type Target = [kind: TargetKind, path: string | null];
export type ModuleEdge = [
  from: string, start: number, end: number, site: Specifier["kind"], specifier: string,
  kind: TargetKind, target: string | null,
];

const unresolved: Target = ["unresolved", null];

// tsrs_ast::Kind values pinned by the TSNS encoder.
const EXPORT_KEYWORD = 94;
const IMPORT_DECLARATION = 274;
const EXPORT_ASSIGNMENT = 279;
const EXPORT_DECLARATION = 280;

function hasEsmSyntax(snapshot: Snapshot, file: number): boolean {
  const root = snapshot.node(snapshot.file(file).root);
  for (let i = 0; i < root.childCount; i++) {
    const statement = snapshot.node(root.firstChild + i);
    if (statement.kind === IMPORT_DECLARATION || statement.kind === EXPORT_DECLARATION ||
      statement.kind === EXPORT_ASSIGNMENT) return true;
    for (let j = 0; j < statement.childCount; j++) {
      if (snapshot.node(statement.firstChild + j).kind === EXPORT_KEYWORD) return true;
    }
  }
  return false;
}

/** Select explicit literal edges in the program the compiler loaded. */
export function moduleEdges(snapshot: Snapshot, fs: Fs, nodeLib: string): ModuleEdge[] {
  const resolver = new Cached(fs);
  const paths: string[] = [];
  const byPath = new Map<string, number>();
  const byRealPath = new Map<string, number>();
  const edges: ModuleEdge[] = [];
  for (let file = 0; file < snapshot.fileCount; file++) {
    const path = snapshot.string(snapshot.file(file).path);
    paths.push(path);
    byPath.set(path, file);
    const real = fs.real(path);
    if (!byRealPath.has(real)) byRealPath.set(real, file);
  }

  for (let file = 0; file < paths.length; file++) {
    const from = paths[file];
    const sites = snapshot.specifiers(file);
    const cjs = isJsName(from) && format(fs, from, () => hasEsmSyntax(snapshot, file)) === "cjs";
    const imports = new Map<string, Target>();
    const requires = new Map<string, Target>();

    // Rust keys its runtime module table by importer, specifier and loader.
    // Sites can share an entry even when one has different import attributes.
    for (const site of sites) {
      const targets = site.loader === "require" ? requires : imports;
      if (targets.has(site.text)) continue;
      const resolution = runtimeTarget(snapshot, resolver, site);
      if (resolution === undefined) continue;
      targets.set(site.text, resolution.ok ? npmTarget(site, resolution.path) : unresolved);
    }

    for (const site of sites) {
      if (site.loader === "require" && !cjs) continue;
      const targets = site.loader === "require" ? requires : imports;
      const runtime = targets.get(site.text);
      const builtin = builtinName(site.text);
      let target: Target = unresolved;
      if (site.loader === "require" && runtime !== undefined) {
        target = runtime;
      } else if (builtin !== undefined) {
        const path = joinPath(nodeLib, builtin + ".ts");
        if (byPath.has(path)) target = ["builtin", path];
      } else if (site.kind === "dynamic" && site.text.startsWith("node:")) {
        target = ["unknown-builtin", null];
      } else if (runtime !== undefined) {
        target = runtime;
      } else if (site.loader === "import" && site.target !== NONE) {
        target = ["checker", paths[site.target]];
      }
      const node = snapshot.node(site.node);
      edges.push([from, node.start, node.end, site.kind, site.text, target[0], target[1]]);
    }
  }
  return edges;

  function npmTarget(site: Specifier, path: string): Target {
    const imports = site.loader === "import";
    if (imports && site.textAttribute) return ["text", path];
    if (path.endsWith(".json")) return imports && !site.json ? unresolved : ["json", path];
    if (imports && isTextName(path)) return ["text", path];
    if (!imports && path.endsWith(".node")) return ["native-addon", path];
    const file = byPath.get(path) ?? byRealPath.get(path);
    if (file === undefined) return unresolved;
    if (isTsName(path)) return ["esm", paths[file]];
    const kind = format(fs, path, () => hasEsmSyntax(snapshot, file));
    return kind === "esm" || kind === "cjs" ? [kind, paths[file]] : unresolved;
  }
}
