// delete on a dictionary narrowed from a dynamic value (`const r = data as Record<string, unknown>`, still held as a dynamic value): @google/genai _common.ts moveValueByPath
function strip(data: unknown, prefix: string): void {
  if (typeof data === 'object' && data !== null && !Array.isArray(data)) {
    const dataRecord = data as Record<string, unknown>;
    const keys = Object.keys(dataRecord).filter((k) => k.startsWith(prefix));
    for (const k of keys) {
      delete dataRecord[k];
    }
  }
}
const o: unknown = JSON.parse('{"_a":1,"b":2,"_c":3}');
strip(o, '_');
console.log(JSON.stringify(o));
const obj: Record<string, unknown> = { inlinedResponses: [1], x: 2 };
obj['inlinedEmbedContentResponses'] = obj['inlinedResponses'];
delete obj['inlinedResponses'];
console.log(JSON.stringify(obj));
