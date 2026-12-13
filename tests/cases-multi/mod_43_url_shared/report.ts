// A module that uses URL only in types: no new, and no instanceof.
export interface Link {
  label: string;
  target: URL;
}

export function describe(u: URL): string {
  return u.origin + " 路径 " + u.pathname + " 参数 " + u.searchParams.size;
}

export function sameSite(a: URL, b: URL): boolean {
  return a.host === b.host;
}
