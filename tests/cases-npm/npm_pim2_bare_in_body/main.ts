// A package without a stub (fake-sdk: types only for tsn) used inside one function body: in the body-level runtime-unsupported
// mode only the statements using it become TsnUnsupportedError throws (src/codegen/npmbody.rs); the rest of the program compiles
// and runs (pi: `new Anthropic(...)` inside one provider function must not block the modules importing it).
import Client, { type ClientOptions } from "fake-sdk";

interface Provider {
  name: string;
  run(): string;
}

function sdkProvider(opts: ClientOptions): Provider {
  return {
    name: "sdk",
    run(): string {
      const c = new Client(opts);
      return "key " + c.apiKey;
    },
  };
}

const plain: Provider = { name: "plain", run: () => "plain ran" };
const providers: Provider[] = [plain, sdkProvider({ apiKey: "sk-test" })];
for (const p of providers) {
  console.log(p.name);
}
const which = process.argv.includes("--sdk") ? 1 : 0;
console.log(providers[which].run());
