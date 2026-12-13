// `this` in a static field initializer is the class being defined (openai's client.ts: `static OpenAI = this;`).
class Client {
  static Client = this;
  static VERSION = "1.0";
  static label = this.name + "/" + this.VERSION;
  hello(): string {
    return "hi";
  }
}
class Sub extends Client {}
const C = Client.Client;
console.log(C === Client, new C().hello(), Client.label, Sub.Client === Client);
