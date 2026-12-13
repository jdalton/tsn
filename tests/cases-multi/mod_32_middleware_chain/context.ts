// Request context module: defines the request and result types shared by the middleware chain, and provides constructors and description functions.
export interface RequestContext {
  id: number;
  method: string;
  path: string;
  token: string;
  ip: string;
  tags: string[];
}

export interface ChainResult {
  requestId: number;
  passed: string[];
  blockedBy: string;
  status: number;
}

export function makeRequest(id: number, method: string, path: string, token: string, ip: string): RequestContext {
  return { id, method, path, token, ip, tags: [] };
}

export function describeRequest(ctx: RequestContext): string {
  return ctx.method + " " + ctx.path + " @" + ctx.ip;
}

export function isPrivileged(ctx: RequestContext): boolean {
  return ctx.token === "admin-token";
}
