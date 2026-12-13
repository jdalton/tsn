export function fromWire(o: unknown, tag: string): Record<string, unknown> {
  return { tag, value: (o as Record<string, unknown>)['v'] };
}
