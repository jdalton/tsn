// pi openai-codex-responses.ts mapCodexEvents: in an async generator, `const response = (event as {...}).response;`
// then `response ? { ...response, status } : response` -- the false branch reads a const narrowed to undefined into an unannotated const
type Ev = Record<string, unknown>;

function norm(s: unknown): "done" | undefined {
  return s === "completed" ? "done" : undefined;
}

async function* map(events: Ev[]): AsyncGenerator<Ev> {
  for (const event of events) {
    await Promise.resolve();
    const response = (event as { response?: { status?: unknown; end_turn?: unknown } }).response;
    const normalized = response ? { ...response, status: norm(response.status) } : response;
    yield { type: "out", response: normalized };
  }
}

async function main(): Promise<void> {
  for await (const e of map([{ response: { status: "completed", end_turn: true } }, {}, { response: undefined }])) {
    const r = e.response as { status?: string; end_turn?: boolean } | undefined;
    console.log(e.type, r === undefined, r?.status, r?.end_turn);
  }
}
main();
