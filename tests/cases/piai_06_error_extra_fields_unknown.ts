// pi's formatMistralError (api/mistral-conversations.ts): a caught error is viewed as `Error & { statusCode?: unknown; body?: unknown }`
// and its fields are tested with typeof. The error may be a subclass with those fields (MistralHttpError) or a plain Error without them.
class HttpError extends Error {
  statusCode: number;
  body: string;
  constructor(statusCode: number, body: string, statusText: string) {
    super(statusText || `Request failed with status ${statusCode}`);
    this.name = "HttpError";
    this.statusCode = statusCode;
    this.body = body;
  }
}

function format(error: unknown): string {
  if (error instanceof Error) {
    const httpError = error as Error & { statusCode?: unknown; body?: unknown };
    const statusCode = typeof httpError.statusCode === "number" ? httpError.statusCode : undefined;
    const bodyText = typeof httpError.body === "string" ? httpError.body.trim() : undefined;
    if (statusCode !== undefined && bodyText) return `API error (${statusCode}): ${bodyText}`;
    if (statusCode !== undefined) return `API error (${statusCode}): ${error.message}`;
    return error.message;
  }
  return JSON.stringify(error);
}

async function fail(kind: number): Promise<void> {
  await null;
  if (kind === 0) throw new HttpError(429, ' {"message":"slow down"} ', "");
  if (kind === 1) throw new HttpError(500, "", "Internal");
  if (kind === 2) throw new Error("No API key");
  throw { code: 7 };
}

async function main(): Promise<void> {
  for (const k of [0, 1, 2, 3]) {
    try {
      await fail(k);
    } catch (e) {
      console.log(format(e));
    }
  }
}
main();
