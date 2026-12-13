# npm_genai_01_stream

@google/genai 3.6.1 compiled from its original source (lib/npm/_src/@google/genai, route ①) with a fake `fetch` that answers with a
server-sent-event stream: request building (URL, headers, JSON body through the SDK's path-based converters) and response parsing
(`chunk.json() as GenerateContentResponse`, converters, `Object.assign(new GenerateContentResponse(), resp)`), read the way pi's
google provider reads the chunks.

`expect.txt` is the output of the real package under Node (the package and its dependencies — google-auth-library, ws, protobufjs,
p-retry — are too heavy to vendor into tests/cases-npm/node_modules). Regenerate it with pi-mono's node_modules (same version, 3.6.1):

    cd tests/cases-npm/npm_genai_01_stream
    ln -s <pi-mono>/node_modules node_modules && node --experimental-strip-types main.ts > expect.txt; rm node_modules

The user agent contains the Node version (`gl-node/v24.21.0`); tsn's `process.version` is the same constant (lib/node/process.ts).
