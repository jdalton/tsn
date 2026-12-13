// An interface whose only member is keyed by a const unique symbol with a runtime value (openai 7.59.0's
// `interface X509Transport { readonly [x509TransportBrand]: true }`, held in the optional client option `x509Transport?:`).
// Symbol-keyed members are left out of the named properties, so the type looked like an empty object type that is neither
// `{}` nor a phantom brand (the key is a real Symbol) and was refused ("还不支持这个类型：Transport"): every pi file reaching
// openai's client stopped there after the w-piai merge. Its sym_ field (symprop.rs) is a field like any other.
const transportBrand: unique symbol = Symbol("transport");
interface Transport { readonly [transportBrand]: true }
interface Options { name: string; transport?: Transport | undefined }
class Client {
  opts: Options;
  constructor(opts: Options) { this.opts = opts; }
  hasTransport(): boolean { return this.opts.transport !== undefined; }
  brand(): boolean { return this.opts.transport?.[transportBrand] === true; }
}
const t: Transport = { [transportBrand]: true };
const a = new Client({ name: "a" });
const b = new Client({ name: "b", transport: t });
console.log(a.opts.name, a.hasTransport(), a.brand());
console.log(b.opts.name, b.hasTransport(), b.brand());
console.log(t[transportBrand], a.opts.transport?.[transportBrand], b.opts.transport?.[transportBrand]);
