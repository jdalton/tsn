// A package without a stub: using its runtime members (new-ing its class) reports explicitly which member.
import Client, { type ClientOptions } from "fake-sdk";

const 选项: ClientOptions = { apiKey: "sk-test" };
const c = new Client(选项);
console.log(c.apiKey);
