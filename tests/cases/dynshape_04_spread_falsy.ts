// tsn-node-flags: --experimental-transform-types
// Spreading `x && { … }` (false / undefined / an object) into a dynamic-shaped object literal: @google/genai types.ts createPartFromUri
enum Level { LOW = "LOW", HIGH = "HIGH" }
declare interface Part { text?: string; fileData?: { fileUri?: string; mimeType?: string }; mediaResolution?: { level?: Level } }
function getValueByPath(data: unknown, keys: string[]): unknown {
  for (const k of keys) {
    if (typeof data !== 'object' || data === null) return undefined;
    data = (data as Record<string, unknown>)[k];
  }
  return data;
}
function createPartFromUri(uri: string, mimeType: string, mediaResolution?: Level): Part {
  return {
    fileData: { fileUri: uri, mimeType: mimeType },
    ...(mediaResolution && { mediaResolution: { level: mediaResolution } }),
  };
}
const a = createPartFromUri('gs://a', 'image/png');
const b = createPartFromUri("gs://b", "image/png", Level.HIGH);
console.log(JSON.stringify(a), JSON.stringify(b), getValueByPath(b, ['mediaResolution', 'level']), getValueByPath(a, ['fileData', 'fileUri']));
