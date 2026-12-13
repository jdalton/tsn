// openai 7.59.0's APIPromise (core/api-promise.ts), reached only through `import type` (pi's models.ts imports every provider; the openai
// ones use the SDK only in types here): its constructor's parameter default `parseResponse = defaultParseResponse` names a function of
// that never-run module. The member body was already a stop (codegen/typeonly.rs), but the default was still generated: it pulled in
// defaultParseResponse, whose call to loggerFor (not generated) broke the C ("implicit declaration of function"). Likewise a field initializer
// naming the module's const (lib/classes/http.ts).
import type { Options } from "./client.ts";
const o: Options = { name: "x" };
console.log(o.name, o.promise === undefined, o.parser === undefined);
