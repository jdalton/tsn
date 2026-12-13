// Mock HTTP module: returns preset status codes and text responses by path, counts requests, and simulates the network boundary.
import type { ApiResponse } from "./types.ts";

let calls = 0;

const ROUTES: Record<string, ApiResponse> = {
  "/health": { status: 200, body: "ok" },
  "/users": {
    status: 200,
    body: "1|Ada|admin|1;2|Bob|dev|1;3|Cara|ops|0;4|Dan|qa|1",
  },
  "/users/1": { status: 200, body: "1|Ada|admin|1" },
  "/users/2": { status: 200, body: "2|Bob|dev|1" },
  "/users/0": { status: 200, body: "0|Zero" },
  "/users/9": { status: 404, body: "user 9 not found" },
  "/users/7": { status: 500, body: "upstream timeout" },
};

export function request(path: string): ApiResponse {
  calls += 1;
  const hit = ROUTES[path];
  if (hit === undefined) {
    return { status: 404, body: "no route: " + path };
  }
  return { status: hit.status, body: hit.body };
}

export function requestCount(): number {
  return calls;
}
