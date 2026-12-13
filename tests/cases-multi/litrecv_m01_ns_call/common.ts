export function getValueByPath(data: unknown, keys: string[]): unknown {
  for (const k of keys) {
    if (typeof data !== 'object' || data === null) return undefined;
    data = (data as Record<string, unknown>)[k];
  }
  return data;
}
