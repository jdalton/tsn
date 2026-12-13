// globalThis.fetch as a function value (pi: mcp/src/oauth/client-settings.ts `fetch: McpFetch = globalThis.fetch`,
// coding-agent/src/core/http-dispatcher.ts `const originalGlobalFetch = globalThis.fetch`). Regression guard for the global-probe rules
// (codegen/gprobe.rs): a global declared in the declaration files keeps its normal meaning when read off globalThis.
type McpFetch = (input: string | URL, init?: RequestInit) => Promise<Response>;

function timedFetch(fetch: McpFetch = globalThis.fetch): McpFetch {
  return (input, init) => fetch(input, { ...init });
}

const originalGlobalFetch = globalThis.fetch;
let installedGlobalFetch: typeof globalThis.fetch | undefined;

function usingOriginal(): boolean {
  return installedGlobalFetch === undefined ? globalThis.fetch === originalGlobalFetch : globalThis.fetch === installedGlobalFetch;
}

console.log(typeof timedFetch(), typeof originalGlobalFetch, usingOriginal());
installedGlobalFetch = globalThis.fetch;
console.log(usingOriginal(), typeof globalThis.fetch, typeof globalThis.setTimeout);
