// JSON-like SDK data types read and written both by field and by path (the shape of generated SDKs such as @google/genai):
// interfaces passed to `getValueByPath(data: unknown, …)` (computed-key reads) are stored as dictionaries (codegen/dynshape.rs),
// so union members without a discriminant decode from JSON as-is and keep every key the server sent.
declare interface FunctionCall { id?: string; args?: Record<string, unknown>; name?: string; }
declare interface Part { text?: string; thought?: boolean; functionCall?: FunctionCall; thoughtSignature?: string; }
declare interface Content { parts?: Part[]; role?: string; }
type PartUnion = Part | string;
type ContentUnion = Content | PartUnion[] | PartUnion;
declare interface Candidate { content?: Content; finishReason?: string; index?: number; }
declare interface UsageMetadata { promptTokenCount?: number; candidatesTokenCount?: number; totalTokenCount?: number; }
class GenerateContentResponse {
  candidates?: Candidate[];
  responseId?: string;
  usageMetadata?: UsageMetadata;
}
declare interface GenerateContentParameters { model: string; contents: ContentUnion[]; config?: { temperature?: number; maxOutputTokens?: number }; }

function setValueByPath(data: Record<string, unknown>, keys: string[], value: unknown): void {
  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i];
    if (!data[key] || typeof data[key] !== 'object') {
      data[key] = {};
    }
    data = data[key] as Record<string, unknown>;
  }
  const keyToSet = keys[keys.length - 1];
  const existingData = data[keyToSet];
  if (existingData !== undefined) {
    if (!value || (typeof value === 'object' && Object.keys(value).length === 0)) return;
    if (value === existingData) return;
    if (typeof existingData === 'object' && typeof value === 'object' && existingData !== null && value !== null) {
      Object.assign(existingData, value);
    } else {
      throw new Error(`Cannot set value for an existing key. Key: ${keyToSet}`);
    }
  } else {
    data[keyToSet] = value;
  }
}

function getValueByPath(data: unknown, keys: string[], defaultValue: unknown = undefined): unknown {
  try {
    if (keys.length === 1 && keys[0] === '_self') return data;
    for (let i = 0; i < keys.length; i++) {
      if (typeof data !== 'object' || data === null) return defaultValue;
      const key = keys[i];
      if (key.endsWith('[]')) {
        const keyName = key.slice(0, -2);
        if (keyName in data) {
          const arrayData = (data as Record<string, unknown>)[keyName];
          if (!Array.isArray(arrayData)) return defaultValue;
          return arrayData.map((d) => getValueByPath(d, keys.slice(i + 1), defaultValue));
        } else {
          return defaultValue;
        }
      } else {
        data = (data as Record<string, unknown>)[key];
      }
    }
    return data;
  } catch (error) {
    if (error instanceof TypeError) return defaultValue;
    throw error;
  }
}

function partToMldev(fromObject: Part): Record<string, unknown> {
  const toObject: Record<string, unknown> = {};
  const fromFunctionCall = getValueByPath(fromObject, ['functionCall']);
  if (fromFunctionCall != null) setValueByPath(toObject, ['functionCall'], fromFunctionCall);
  const fromText = getValueByPath(fromObject, ['text']);
  if (fromText != null) setValueByPath(toObject, ['text'], fromText);
  const fromThought = getValueByPath(fromObject, ['thought']);
  if (fromThought != null) setValueByPath(toObject, ['thought'], fromThought);
  return toObject;
}

function contentToMldev(fromObject: Content): Record<string, unknown> {
  const toObject: Record<string, unknown> = {};
  const fromParts = getValueByPath(fromObject, ['parts']);
  if (fromParts != null) {
    let transformedList = fromParts;
    if (Array.isArray(transformedList)) {
      transformedList = transformedList.map((item) => partToMldev(item));
    }
    setValueByPath(toObject, ['parts'], transformedList);
  }
  const fromRole = getValueByPath(fromObject, ['role']);
  if (fromRole != null) setValueByPath(toObject, ['role'], fromRole);
  return toObject;
}

function tContent(origin: ContentUnion): Content {
  if (typeof origin === 'string') return { role: 'user', parts: [{ text: origin }] };
  if (Array.isArray(origin)) return { role: 'user', parts: origin.map((p) => (typeof p === 'string' ? { text: p } : p)) };
  if ('parts' in origin || 'role' in origin) return origin as Content;
  return { role: 'user', parts: [origin as Part] };
}

function paramsToMldev(fromObject: GenerateContentParameters): Record<string, unknown> {
  const toObject: Record<string, unknown> = {};
  const fromContents = getValueByPath(fromObject, ['contents']);
  if (fromContents != null) {
    let transformedList = (fromContents as ContentUnion[]).map((c) => tContent(c));
    setValueByPath(toObject, ['contents'], transformedList.map((item) => contentToMldev(item)));
  }
  const fromTemp = getValueByPath(fromObject, ['config', 'temperature']);
  if (fromTemp != null) setValueByPath(toObject, ['generationConfig', 'temperature'], fromTemp);
  const fromMax = getValueByPath(fromObject, ['config', 'maxOutputTokens']);
  if (fromMax != null) setValueByPath(toObject, ['generationConfig', 'maxOutputTokens'], fromMax);
  return toObject;
}

function candidateFromMldev(fromObject: Candidate): Record<string, unknown> {
  const toObject: Record<string, unknown> = {};
  const fromContent = getValueByPath(fromObject, ['content']);
  if (fromContent != null) setValueByPath(toObject, ['content'], fromContent);
  const fromFinishReason = getValueByPath(fromObject, ['finishReason']);
  if (fromFinishReason != null) setValueByPath(toObject, ['finishReason'], fromFinishReason);
  const fromIndex = getValueByPath(fromObject, ['index']);
  if (fromIndex != null) setValueByPath(toObject, ['index'], fromIndex);
  return toObject;
}

function responseFromMldev(fromObject: GenerateContentResponse): Record<string, unknown> {
  const toObject: Record<string, unknown> = {};
  const fromCandidates = getValueByPath(fromObject, ['candidates']);
  if (fromCandidates != null) {
    let transformedList = fromCandidates;
    if (Array.isArray(transformedList)) {
      transformedList = transformedList.map((item) => candidateFromMldev(item));
    }
    setValueByPath(toObject, ['candidates'], transformedList);
  }
  const fromResponseId = getValueByPath(fromObject, ['responseId']);
  if (fromResponseId != null) setValueByPath(toObject, ['responseId'], fromResponseId);
  const fromUsage = getValueByPath(fromObject, ['usageMetadata']);
  if (fromUsage != null) setValueByPath(toObject, ['usageMetadata'], fromUsage);
  return toObject;
}

const params: GenerateContentParameters = {
  model: 'm',
  contents: [{ role: 'user', parts: [{ text: 'hi' }, { functionCall: { name: 'f', args: { a: 1 } } }] }, 'plain'],
  config: { temperature: 0.5, maxOutputTokens: 32 },
};
console.log(JSON.stringify(paramsToMldev(params)));

// a server response with keys the types do not declare (safetyRatings, modelVersion): kept, like Node
const sse = '{"candidates":[{"content":{"role":"model","parts":[{"text":"Hel","thought":true,"thoughtSignature":"sig"},{"functionCall":{"name":"read","args":{"path":"a.ts","n":2}}}]},"finishReason":"STOP","index":0,"safetyRatings":[]}],"usageMetadata":{"promptTokenCount":5,"candidatesTokenCount":7,"totalTokenCount":12},"modelVersion":"x","responseId":"r1"}';
const resp = responseFromMldev(JSON.parse(sse) as GenerateContentResponse);
const typed = new GenerateContentResponse();
Object.assign(typed, resp);
const cand = typed.candidates?.[0];
if (cand?.content?.parts) {
  for (const part of cand.content.parts) {
    if (part.text !== undefined) console.log('text', part.text, part.thought === true, part.thoughtSignature);
    if (part.functionCall) console.log('call', part.functionCall.name, JSON.stringify(part.functionCall.args ?? {}));
  }
}
console.log(cand?.finishReason, typed.responseId, typed.usageMetadata?.totalTokenCount);
const direct = JSON.parse(sse).candidates[0].content as Content;
console.log(direct.role, direct.parts?.length, JSON.stringify(direct));
console.log(JSON.stringify(typed));
