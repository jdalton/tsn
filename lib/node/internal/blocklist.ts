// net.SocketAddress and net.BlockList (Node's internal/socketaddress.js, internal/blocklist.js and the rules of
// src/node_sockaddr.cc). Not yet: SocketAddress.parse, transfer to workers.
import { codedError, codedRangeError, codedTypeError, describeReceived, invalidArgType, invalidArgValue, outOfRange } from "./errors.ts";
import { validateObject, validateString } from "./validators.ts";

declare function __tsn2_unsupported(what: string): never;

// ---- addresses: an array of 4 or 16 bytes ----
function parse4(s: string): number[] | undefined {
  const parts = s.split(".");
  if (parts.length !== 4) return undefined;
  const out: number[] = [];
  for (const p of parts) {
    if (!/^(0|[1-9][0-9]{0,2})$/.test(p) || +p > 255) return undefined;
    out.push(+p);
  }
  return out;
}
function parse6(s: string): number[] | undefined {
  const zone = s.indexOf("%");
  if (zone !== -1) s = s.slice(0, zone);
  let tail: number[] = [];
  if (s.includes(".")) {   // the last four bytes as an IPv4 address
    const colon = s.lastIndexOf(":");
    const t = colon === -1 ? undefined : parse4(s.slice(colon + 1));
    if (t === undefined) return undefined;
    tail = t;
    s = s.slice(0, colon + 1);
    s = s.endsWith("::") ? s : s.slice(0, -1);
    if (s === "") return undefined;
  }
  const groups = (t: string): number[] | undefined => {
    const out: number[] = [];
    if (t === "") return out;
    for (const g of t.split(":")) {
      if (!/^[0-9a-fA-F]{1,4}$/.test(g)) return undefined;
      const v = parseInt(g, 16);
      out.push(v >> 8, v & 255);
    }
    return out;
  };
  const halves = s.split("::");
  if (halves.length > 2) return undefined;
  const a = groups(halves[0]), b = halves.length === 2 ? groups(halves[1]) : [];
  if (a === undefined || b === undefined) return undefined;
  const n = a.length + b.length + tail.length;
  if (halves.length === 1 ? n !== 16 : n > 14) return undefined;
  const zeros: number[] = new Array(16 - n).fill(0);
  return [...a, ...zeros, ...b, ...tail];
}
// uv_inet_ntop
function text(a: number[]): string {
  if (a.length === 4) return a.join(".");
  const w: number[] = [];
  for (let i = 0; i < 16; i += 2) w.push(a[i] * 256 + a[i + 1]);
  let base = -1, len = 0;
  for (let i = 0; i < 8; i++) {
    let j = i;
    while (j < 8 && w[j] === 0) j++;
    if (j - i > len && j - i >= 2) {
      base = i;
      len = j - i;
    }
  }
  if (base === 0 && (len === 6 || (len === 5 && w[5] === 0xffff))) return (len === 6 ? "::" : "::ffff:") + a.slice(12).join(".");
  const hex = (x: number[]): string => x.map((v) => v.toString(16)).join(":");
  return base === -1 ? hex(w) : hex(w.slice(0, base)) + "::" + hex(w.slice(base + len));
}
function mapped(a: number[]): number[] {
  return a.length === 16 ? a : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 255, 255, ...a];
}
// the sign of a - b; undefined: an IPv4 address and an IPv6 one that is not an IPv4-mapped one
function compare(a: number[], b: number[]): number | undefined {
  if (a.length !== b.length) {
    const six = a.length === 16 ? a : b;
    for (let i = 0; i < 12; i++) if (six[i] !== (i < 10 ? 0 : 255)) return undefined;
  }
  const x = mapped(a), y = mapped(b);
  for (let i = 0; i < 16; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}
function inNetwork(a: number[], net: number[], prefix: number): boolean {
  const x = mapped(a), y = mapped(net);
  let bits = net.length === 4 ? prefix + 96 : prefix;
  for (let i = 0; bits > 0; i++, bits -= 8) {
    const mask = bits >= 8 ? 255 : 255 & (255 << (8 - bits));
    if ((x[i] & mask) !== (y[i] & mask)) return false;
  }
  return true;
}

const bytesOf = new WeakMap<object, number[]>();
const kInspect = Symbol.for("nodejs.util.inspect.custom");
function shown(self: any, name: string, value: any, depth: number, options: any, inspect: any): any {
  if (depth < 0) return self;
  return `${name} ${inspect(value, { ...options, depth: options.depth == null ? null : options.depth - 1 })}`;
}

export class SocketAddress {
  #port: number;
  #flowlabel: number;
  #bytes: number[];
  static isSocketAddress(value: any): boolean {
    return typeof value === "object" && value !== null && bytesOf.has(value);
  }
  constructor(options: any = {}) {
    validateObject(options, "options");
    let family = options.family === undefined ? "ipv4" : options.family;
    const address = options.address === undefined ? (family === "ipv4" ? "127.0.0.1" : "::") : options.address;
    const port = options.port === undefined ? 0 : options.port;
    const flowlabel = options.flowlabel === undefined ? 0 : options.flowlabel;
    if (typeof family?.toLowerCase === "function") family = family.toLowerCase();
    if (family !== "ipv4" && family !== "ipv6") throw invalidArgValue("options.family", options.family);
    if (typeof address !== "string") throw invalidArgType("options.address", "string", address);
    if ((typeof port !== "number" && typeof port !== "string") || (typeof port === "string" && port.trim() === "") || +port !== +port >>> 0 || +port > 0xffff)
      throw codedRangeError("ERR_SOCKET_BAD_PORT", `options.port should be >= 0 and < 65536. ${describeReceived(port)}.`);
    if (typeof flowlabel !== "number") throw invalidArgType("options.flowlabel", "number", flowlabel);
    if (!Number.isInteger(flowlabel)) throw outOfRange("options.flowlabel", "an integer", flowlabel);
    if (flowlabel < 0 || flowlabel > 4294967295) throw outOfRange("options.flowlabel", ">= 0 && <= 4294967295", flowlabel);
    const b = family === "ipv4" ? parse4(address) : parse6(address);
    if (b === undefined) throw codedError("ERR_INVALID_ADDRESS", "Invalid socket address");
    this.#bytes = b;
    this.#port = +port;
    this.#flowlabel = flowlabel;
    bytesOf.set(this, b);
  }
  get address(): string {
    return text(this.#bytes);
  }
  get port(): number {
    return this.#port;
  }
  get family(): string {
    return this.#bytes.length === 4 ? "ipv4" : "ipv6";
  }
  get flowlabel(): number {
    return this.#flowlabel;
  }
  [kInspect](depth: number, options: any, inspect: any): any {
    return shown(this, "SocketAddress", this.toJSON(), depth, options, inspect);
  }
  toJSON(): any {
    return { address: this.address, port: this.port, family: this.family, flowlabel: this.flowlabel };
  }
  static parse(input: unknown): SocketAddress | undefined {
    validateString(input, "input");
    return __tsn2_unsupported("net.SocketAddress.parse");
  }
}

function addressOf(v: any, name: string, family: unknown): number[] {
  if (SocketAddress.isSocketAddress(v)) return bytesOf.get(v) as number[];
  validateString(v, name);
  validateString(family, "family");
  return bytesOf.get(new SocketAddress({ address: v, family: family })) as number[];
}
function checkPrefix(prefix: any, a: number[]): void {
  const max = a.length === 4 ? 32 : 128;
  if (typeof prefix !== "number") throw invalidArgType("prefix", "number", prefix);
  if (!Number.isInteger(prefix)) throw outOfRange("prefix", "an integer", prefix);
  if (prefix < 0 || prefix > max) throw outOfRange("prefix", `>= 0 && <= ${max}`, prefix);
}
function parseCIDR(cidr: any): [string, number, string] {
  validateString(cidr, "cidr");
  const slash = cidr.lastIndexOf("/");
  if (slash === -1) throw invalidArgValue("cidr", cidr, 'must contain a prefix length (e.g. "10.0.0.0/8")');
  const address = cidr.slice(0, slash), p = cidr.slice(slash + 1), prefix = parseInt(p, 10);
  if (Number.isNaN(prefix) || `${prefix}` !== p) throw invalidArgValue("cidr", cidr, "prefix length must be a valid integer");
  return [address, prefix, address.includes(":") ? "ipv6" : "ipv4"];
}
function familyName(a: number[]): string {
  return a.length === 4 ? "IPv4" : "IPv6";
}
function checkArray(v: any, name: string): void {
  if (!Array.isArray(v)) throw codedTypeError("ERR_INVALID_ARG_TYPE", `The "${name}" argument must be an instance of Array. ${describeReceived(v)}`);
}

interface Rule { text: string; from: number[]; to: number[] | undefined; prefix: number }

export class BlockList {
  // newest first
  #addresses: Rule[] = [];
  #subnets: Rule[] = [];
  #ranges: Rule[] = [];
  static isBlockList(value: any): boolean {
    return typeof value === "object" && value !== null && #addresses in value;
  }
  static PRIVATE_RANGES: readonly string[] = Object.freeze(["10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16", "127.0.0.0/8", "::1/128", "169.254.0.0/16", "fe80::/10", "fc00::/7"]);
  [kInspect](depth: number, options: any, inspect: any): any {
    return shown(this, "BlockList", { rules: this.rules }, depth, options, inspect);
  }
  #putAddress(a: number[]): void {
    const t = `Address: ${familyName(a)} ${text(a)}`;
    if (!this.#addresses.some((r) => r.text === t)) this.#addresses.unshift({ text: t, from: a, to: undefined, prefix: 0 });
  }
  addAddress(address: any, family: any = "ipv4"): void {
    this.#putAddress(addressOf(address, "address", family));
  }
  addAddresses(addresses: any, family: any = "ipv4"): void {
    checkArray(addresses, "addresses");
    validateString(family, "family");
    const all: number[][] = [];
    for (let i = 0; i < addresses.length; i++) all.push(addressOf(addresses[i], `addresses[${i}]`, family));
    for (const a of all) this.#putAddress(a);
  }
  addRange(start: any, end: any, family: any = "ipv4"): void {
    const a = addressOf(start, "start", family), b = addressOf(end, "end", family);
    const c = compare(a, b);
    if (c !== undefined && c > 0) {
      const port = SocketAddress.isSocketAddress(start) ? start.port : 0, flow = SocketAddress.isSocketAddress(start) ? start.flowlabel : 0;
      throw codedTypeError("ERR_INVALID_ARG_VALUE", `The argument 'start' must come before end. Received SocketAddress { address: '${text(a)}', port: ${port}, family: '${familyName(a).toLowerCase()}', flowlabel: ${flow} }`);
    }
    this.#ranges.unshift({ text: `Range: ${familyName(a)} ${text(a)}-${text(b)}`, from: a, to: b, prefix: 0 });
  }
  addSubnet(network: any, prefix: any, family: any = "ipv4"): void {
    const a = addressOf(network, "network", family);
    checkPrefix(prefix, a);
    this.#subnets.unshift({ text: `Subnet: ${familyName(a)} ${text(a)}/${prefix}`, from: a, to: undefined, prefix: prefix });
  }
  addCIDR(cidr: any): void {
    const [address, prefix, family] = parseCIDR(cidr);
    this.addSubnet(address, prefix, family);
  }
  addCIDRs(cidrs: any): void {
    checkArray(cidrs, "cidrs");
    const parsed: [string, number, string][] = [];
    for (let i = 0; i < cidrs.length; i++) {
      validateString(cidrs[i], `cidrs[${i}]`);
      parsed.push(parseCIDR(cidrs[i]));
    }
    for (const [address, prefix, family] of parsed) this.addSubnet(address, prefix, family);
  }
  removeAddress(address: any, family: any = "ipv4"): void {
    const a = addressOf(address, "address", family), t = `Address: ${familyName(a)} ${text(a)}`;
    this.#addresses = this.#addresses.filter((r) => r.text !== t);
  }
  removeRange(start: any, end: any, family: any = "ipv4"): void {
    const a = addressOf(start, "start", family), b = addressOf(end, "end", family);
    const i = this.#ranges.findIndex((r) => r.text === `Range: ${familyName(a)} ${text(a)}-${text(b)}`);
    if (i !== -1) this.#ranges.splice(i, 1);
  }
  removeSubnet(network: any, prefix: any, family: any = "ipv4"): void {
    const a = addressOf(network, "network", family);
    checkPrefix(prefix, a);
    const i = this.#subnets.findIndex((r) => r.text === `Subnet: ${familyName(a)} ${text(a)}/${prefix}`);
    if (i !== -1) this.#subnets.splice(i, 1);
  }
  removeCIDR(cidr: any): void {
    const [address, prefix, family] = parseCIDR(cidr);
    this.removeSubnet(address, prefix, family);
  }
  check(address: any, family: any = "ipv4"): boolean {
    let a: number[] | undefined;
    if (SocketAddress.isSocketAddress(address)) a = bytesOf.get(address);
    else {
      validateString(address, "address");
      validateString(family, "family");
      a = family.toLowerCase() === "ipv4" ? parse4(address) : parse6(address);
      if (a === undefined) return false;
    }
    const x = a as number[];
    if (this.#addresses.some((r) => compare(x, r.from) === 0)) return true;
    if (this.#subnets.some((r) => inNetwork(x, r.from, r.prefix))) return true;
    return this.#ranges.some((r) => {
      const lo = compare(x, r.from), hi = compare(x, r.to as number[]);
      return lo !== undefined && hi !== undefined && lo >= 0 && hi <= 0;
    });
  }
  clear(): void {
    this.#addresses = [];
    this.#subnets = [];
    this.#ranges = [];
  }
  toJSON(): string[] {
    return this.rules;
  }
  fromJSON(data: any): void {
    const bad = (): TypeError => invalidArgType("data", "string or string[]", data);
    if (typeof data === "string") data = JSON.parse(data);
    if (!Array.isArray(data) || !data.every((x: unknown) => typeof x === "string")) throw bad();
    for (const item of data) {
      if (item.includes("IPv4")) {
        let m = item.match(/Subnet: IPv4 (\d{1,3}(?:\.\d{1,3}){3})\/(\d{1,2})/);
        if (m) {
          this.addSubnet(m[1], parseInt(m[2]));
          continue;
        }
        m = item.match(/Address: IPv4 (\d{1,3}(?:\.\d{1,3}){3})/);
        if (m) {
          this.addAddress(m[1]);
          continue;
        }
        m = item.match(/Range: IPv4 (\d{1,3}(?:\.\d{1,3}){3})-(\d{1,3}(?:\.\d{1,3}){3})/);
        if (m) {
          this.addRange(m[1], m[2]);
          continue;
        }
      }
      if (item.includes("IPv6")) {
        let m = item.match(/Subnet: IPv6 ([0-9a-fA-F:.]{1,45})\/([0-9]{1,3})/i);
        if (m) {
          this.addSubnet(m[1], parseInt(m[2]), "ipv6");
          continue;
        }
        m = item.match(/Address: IPv6 ([0-9a-fA-F:.]{1,45})/i);
        if (m) {
          this.addAddress(m[1], "ipv6");
          continue;
        }
        m = item.match(/Range: IPv6 ([0-9a-fA-F:.]{1,45})-([0-9a-fA-F:.]{1,45})/i);
        if (m) this.addRange(m[1], m[2], "ipv6");
      }
    }
  }
  get rules(): string[] {
    return [...this.#addresses, ...this.#subnets, ...this.#ranges].map((r) => r.text);
  }
  get size(): number {
    return this.#addresses.length + this.#subnets.length + this.#ranges.length;
  }
}
