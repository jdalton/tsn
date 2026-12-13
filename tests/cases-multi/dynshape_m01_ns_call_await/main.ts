// `ns.f(await x, …)` where ns is `import * as ns`: f is a module binding, read before the await like a plain identifier
// (@google/genai models.ts: converters.generateContentResponseFromMldev((await chunk.json()) as …, params))
import * as conv from './conv.ts';

async function json(s: string): Promise<unknown> {
  return JSON.parse(s);
}

async function main(): Promise<void> {
  for (const s of ['{"v":1}', '{"v":"two"}']) {
    const r = conv.fromWire((await json(s)) as Record<string, unknown>, 'chunk');
    console.log(JSON.stringify(r));
  }
}
main();
