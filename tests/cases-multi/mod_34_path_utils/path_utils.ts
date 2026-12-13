// Path utility module: provides simplified split, join and normalize, all processing by slash-separated segments, without depending on node built-in modules.
export function splitPath(path: string): string[] {
  const parts: string[] = [];
  let current = "";
  for (const ch of path) {
    if (ch === "/") {
      if (current.length > 0) parts.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  if (current.length > 0) parts.push(current);
  return parts;
}

export function joinPath(segments: string[]): string {
  const clean: string[] = [];
  for (const segment of segments) {
    if (segment.length > 0) clean.push(segment);
  }
  return "/" + clean.join("/");
}

export function normalizePath(path: string): string | null {
  const stack: string[] = [];
  for (const segment of splitPath(path)) {
    if (segment === ".") continue;
    if (segment === "..") {
      if (stack.length === 0) return null;
      stack.pop();
    } else {
      stack.push(segment);
    }
  }
  return "/" + stack.join("/");
}

export function parentPath(path: string): string | null {
  const normalized = normalizePath(path);
  if (normalized === null) return null;
  const segments = splitPath(normalized);
  segments.pop();
  return joinPath(segments);
}

export function depthOf(path: string): number {
  return splitPath(path).length;
}
