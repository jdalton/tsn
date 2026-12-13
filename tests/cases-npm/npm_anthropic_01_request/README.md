# npm_anthropic_01_request

@anthropic-ai/sdk 0.129.0 compiled from its original source (lib/npm/_src/@anthropic-ai/sdk, route ①), used the way pi's
packages/ai/src/api/anthropic-messages.ts uses it: `class PiAnthropic extends Anthropic` overriding `_shouldResolveDefaultCredentials`,
the client shapes pi builds (API key, OAuth bearer token with its own user-agent, header-owned auth, a `withOptions` clone),
`client.beta.messages.create(body, requestOptions).asResponse()` against a fake `fetch` that answers with an SSE stream (pi reads the
body itself), and a 400 answer surfacing as `Anthropic.APIError` / `BadRequestError` with `status`, `type`, `requestID`, `message`, `error`.

The fake fetch drops `x-stainless-runtime-version`, `x-stainless-os`, `x-stainless-arch` (machine-specific).

`expect.txt` is the output of the real package under Node (not vendored into tests/cases-npm/node_modules). Regenerate it with pi-mono's
node_modules (same version, 0.129.0):

    cd tests/cases-npm/npm_anthropic_01_request
    ln -s <pi-mono>/node_modules node_modules && node --experimental-strip-types main.ts > expect.txt; rm node_modules

Status: the route-① entries are parked in lib/npm/_src/@anthropic-ai/entry/ (see its README) until the SDK compiles completely; until
then this case reports "not supported" (the package is not in tests/cases-npm/node_modules, so without the entry it does not resolve).
With the entries copied back, `TSN_SHOW_UNSUPPORTED=1 bash tests/run-npm.sh anthropic` lists the next SDK gap.
