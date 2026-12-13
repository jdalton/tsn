export interface Provider { id: string; models: string[] }
export function createProvider<T extends Provider>(p: T): T & { ready: true } {
  return { ...p, ready: true };
}
export function parseStreamingJson<T = unknown>(s: string): T {
  return JSON.parse(s.endsWith("}") ? s : s + "}") as T;
}
