import { builtinName, isJsName, isTextName, isTsName } from "./npm.ts";
import { Cached, format, joinPath, type Fs } from "./resolve.ts";
import { resolveSite } from "./resolve-snapshot.ts";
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
  const files: GraphFile[] = [];
  for (let file = 0; file < snapshot.fileCount; file++) {
    const path = snapshot.string(snapshot.file(file).path);
    const sites: GraphSite[] = [];
    for (const site of snapshot.specifiers(file)) {
      const node = snapshot.node(site.node);
      sites.push({ ...site, start: node.start, end: node.end });
    }
    files.push({ path, sites, esmSyntax: hasEsmSyntax(snapshot, file) });
  }
  return resolveEdges(files, fs, nodeLib);
}

// The build-time protocol uses only this projection of the frontend program.
// target is the checker file index (or NONE), never the runtime resolution.
type GraphSite = Omit<Specifier, "node"> & { start: number; end: number };
export interface GraphFile {
  path: string;
  sites: GraphSite[];
  esmSyntax: boolean;
}

export function resolveEdges(files: GraphFile[], fs: Fs, nodeLib: string): ModuleEdge[] {
  const resolver = new Cached(fs);
  const paths: string[] = [];
  const byPath = new Map<string, number>();
  const byRealPath = new Map<string, number>();
  const edges: ModuleEdge[] = [];
  for (let file = 0; file < files.length; file++) {
    const path = files[file].path;
    paths.push(path);
    byPath.set(path, file);
    const real = fs.real(path);
    if (!byRealPath.has(real)) byRealPath.set(real, file);
  }

  for (let file = 0; file < paths.length; file++) {
    const from = paths[file];
    const sites = files[file].sites;
    const cjs = isJsName(from) && format(fs, from, () => files[file].esmSyntax) === "cjs";
    const imports = new Map<string, Target>();
    const requires = new Map<string, Target>();
    const subpaths = new Map<string, Target>();

    // Rust keys its runtime module table by importer, specifier and resolution mode.
    // Sites can share an entry even when one has different import attributes.
    for (const site of sites) {
      const targets = site.loader === "require" ? requires : site.probeSubpath ? subpaths : imports;
      if (targets.has(site.text)) continue;
      const resolution = resolveSite(resolver, from, site, paths[site.target]);
      if (resolution === undefined) continue;
      targets.set(site.text, resolution.ok ? npmTarget(site, resolution.path) : unresolved);
    }

    for (const site of sites) {
      if (site.loader === "require" && !cjs) continue;
      const targets = site.loader === "require" ? requires : site.probeSubpath ? subpaths : imports;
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
      edges.push([from, site.start, site.end, site.kind, site.text, target[0], target[1]]);
    }
  }
  return edges;

  function npmTarget(site: GraphSite, path: string): Target {
    const imports = site.loader === "import";
    if (imports && site.textAttribute) return ["text", path];
    if (path.endsWith(".json")) return imports && !site.json ? unresolved : ["json", path];
    if (imports && isTextName(path)) return ["text", path];
    if (!imports && path.endsWith(".node")) return ["native-addon", path];
    const file = byPath.get(path) ?? byRealPath.get(path);
    if (file === undefined) return unresolved;
    if (isTsName(path)) return ["esm", paths[file]];
    const kind = format(fs, path, () => files[file].esmSyntax);
    return kind === "esm" || kind === "cjs" ? [kind, paths[file]] : unresolved;
  }
}
