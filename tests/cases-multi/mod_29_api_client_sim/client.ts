// Client module: wraps mock requests, parses pipe-separated user text, and wraps error responses into an ApiError carrying the status code.
import type { PageInfo, UserPage, UserRecord } from "./types.ts";
import { request } from "./http.ts";

export class ApiError extends Error {
  status: number;
  path: string;

  constructor(message: string, status: number, path: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.path = path;
  }
}

function parseUser(raw: string, path: string): UserRecord {
  const parts = raw.split("|");
  if (parts.length !== 4) {
    throw new ApiError("字段数不对: " + parts.length, 502, path);
  }
  const id = Number(parts[0]);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError("编号非法: " + parts[0], 502, path);
  }
  return {
    id: id,
    name: parts[1],
    role: parts[2],
    active: parts[3] === "1",
  };
}

function ensureOk(status: number, body: string, path: string): void {
  if (status !== 200) {
    throw new ApiError("请求失败: " + body, status, path);
  }
}

export function ping(): string {
  const response = request("/health");
  ensureOk(response.status, response.body, "/health");
  return response.body;
}

export function fetchUser(id: number): UserRecord {
  const path = "/users/" + id;
  const response = request(path);
  ensureOk(response.status, response.body, path);
  return parseUser(response.body, path);
}

export function fetchUsers(): UserRecord[] {
  const path = "/users";
  const response = request(path);
  ensureOk(response.status, response.body, path);
  const raws = response.body.split(";");
  const users: UserRecord[] = [];
  for (const raw of raws) {
    users.push(parseUser(raw, path));
  }
  return users;
}

export function pageOf(users: UserRecord[], page: number, size: number): UserPage {
  const start = (page - 1) * size;
  const slice = users.slice(start, start + size);
  const info: PageInfo = { page: page, size: size, total: users.length };
  return { users: slice, page: info };
}
