// Decoding JSON into an interface that is one member of a union without a discriminant (`ContentUnion = Content | Part | …`):
// a fixed union-group struct cannot tell the variants apart, so the cast target is dynamic-shaped (codegen/dynshape.rs) and the
// decoded value is the JSON object itself, extra keys and key order included.
declare interface Content { role?: string; parts?: Part[]; }
declare interface Part { text?: string; inlineData?: { mimeType?: string; data?: string } }
type PartUnion = Part | string;
type ContentUnion = Content | Content[] | PartUnion | PartUnion[];

function describe(u: ContentUnion): string {
  if (typeof u === 'string') return 'string ' + u;
  if (Array.isArray(u)) return 'array ' + u.length;
  if ('parts' in u) return 'content ' + (u.role ?? '?');
  return 'part ' + ((u as Part).text ?? '');
}

const x: unknown = JSON.parse('{"role":"user","parts":[{"text":"hi"},{"inlineData":{"mimeType":"image/png","data":"AA=="}}],"extra":1}');
const c = x as Content;
console.log(c.role, c.parts?.length, c.parts?.[0].text, c.parts?.[1].inlineData?.mimeType);
console.log(JSON.stringify(c));
console.log(describe(c), describe('s'), describe({ text: 't' }), describe([c, c]));
const p = JSON.parse('{"text":"only"}') as Part;
console.log(describe(p), JSON.stringify(p));
