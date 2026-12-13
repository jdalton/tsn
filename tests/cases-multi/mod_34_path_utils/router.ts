// Route matching module: normalizes the request path first, then compares it segment by segment with the route template; static segments must be equal and :name segments extract parameters.
import type { RouteDef } from "./routes.ts";
import { ROUTES, routeKey } from "./routes.ts";
import { normalizePath, splitPath } from "./path_utils.ts";

export interface MatchResult {
  route: RouteDef;
  normalized: string;
  params: string[];
  paramNames: string[];
}

interface TemplateParts {
  staticParts: string[];
  paramNames: string[];
}

function parseTemplate(template: string): TemplateParts {
  const staticParts: string[] = [];
  const paramNames: string[] = [];
  for (const segment of splitPath(template)) {
    if (segment.startsWith(":")) {
      staticParts.push("*");
      paramNames.push(segment.slice(1));
    } else {
      staticParts.push(segment);
    }
  }
  return { staticParts, paramNames };
}

export function matchPath(method: string, rawPath: string): MatchResult | null {
  const queryAt = rawPath.indexOf("?");
  const pathOnly = queryAt >= 0 ? rawPath.slice(0, queryAt) : rawPath;
  const normalized = normalizePath(pathOnly);
  if (normalized === null) return null;
  const segments = splitPath(normalized);
  for (const route of ROUTES) {
    if (route.method !== method) continue;
    const parts = parseTemplate(route.template);
    if (parts.staticParts.length !== segments.length) continue;
    const params: string[] = [];
    let matched = true;
    for (let i = 0; i < segments.length; i++) {
      if (parts.staticParts[i] === "*") {
        params.push(segments[i]);
      } else if (parts.staticParts[i] !== segments[i]) {
        matched = false;
        break;
      }
    }
    if (matched) {
      return { route, normalized, params, paramNames: parts.paramNames };
    }
  }
  return null;
}

export function describeMatch(result: MatchResult): string {
  const paramText = result.paramNames.length === 0 ? "无参数" : result.paramNames.join(",") + "=" + result.params.join(",");
  return result.route.handler + " (" + routeKey(result.route) + ") " + paramText;
}

export function allowedRoles(result: MatchResult, role: string): boolean {
  if (result.route.roles.length === 0) return true;
  return result.route.roles.includes(role);
}
