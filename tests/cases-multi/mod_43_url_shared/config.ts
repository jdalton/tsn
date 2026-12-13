// The interface's base address and the functions for building addresses.
export const API_BASE = new URL("https://api.example.com/v1/");

export function endpoint(name: string, query: Record<string, string>): URL {
  const u = new URL(name, API_BASE);
  for (const key of Object.keys(query)) u.searchParams.set(key, query[key]);
  return u;
}
