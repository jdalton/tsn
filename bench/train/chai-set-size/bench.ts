// chai + pretty-format + loupe: assertion chains (expect / assert) over generated values, most passing and some failing with
// their messages and diff data, and the value printers used for test output.
import * as chaiNs from "chai";
import { format as prettyFormat, plugins } from "pretty-format";
import { inspect } from "loupe";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const chai: any = (chaiNs as any).expect ? chaiNs : (chaiNs as any).default, { expect, assert, AssertionError } = chai;
chai.config.truncateThreshold = 60; chai.config.includeStack = false; chai.config.useProxy = false;
function val(d: number): any { switch (rnd(d > 2 ? 7 : 11)) { case 0: return rnd(1000) / 8; case 1: return word(); case 2: return rnd(2) == 0; case 3: return null; case 4: return undefined; case 5: return new Date(86400000 * rnd(20000)); case 6: return -rnd(50); case 7: { const a = []; const n = rnd(5); for (let i = 0; i < n; i++) a.push(val(d + 1)); return a; } case 8: return new Map<any, any>([[word(), val(d + 1)], [rnd(9), val(d + 1)]]); case 9: return new Set([rnd(5), word(), rnd(5)]); default: { const o: any = {}; const n = 1 + rnd(4); for (let i = 0; i < n; i++) o[word()] = val(d + 1); return o; } } }
let h = 211, passed = 0, failed = 0, bytes = 0;
let slot = 0; const fails: number[] = [];
const check = (f: () => void) => { const k = slot++; try { f(); passed++; } catch (e: any) { if (!(e instanceof AssertionError)) throw e; failed++; fails[k] = (fails[k] || 0) + 1; h = hash(h, e.message + "|" + (e.showDiff ? "d" : "") + (e.operator ?? "")); } };
for (let i = 0; i < 2600; i++) {
  slot = 0; const a = val(0), b = i % 3 == 0 ? JSON.parse(JSON.stringify(a ?? null)) : val(0), n = rnd(100), s = word() + " " + word(), arr = [rnd(9), rnd(9), rnd(9), word()], o = { id: n, name: s, nested: { list: arr, when: new Date(1e12 + i) } };
  check(() => expect(a).to.deep.equal(b)); check(() => expect(n).to.be.a("number").and.be.within(10, 90)); check(() => expect(s).to.match(/^[a-z]+ [a-z]+$/).and.have.lengthOf.at.least(7).and.include("a"));
  check(() => expect(arr).to.be.an("array").that.includes(arr[3]).and.has.lengthOf(4)); check(() => expect(arr).to.have.members([arr[2], arr[0], arr[1], arr[3]]).and.not.be.empty); check(() => expect(o).to.have.nested.property("nested.list[0]").that.is.below(5));
  check(() => expect(o).to.include({ id: n }).and.have.all.keys("id", "name", "nested")); check(() => expect(o).to.deep.include({ nested: { list: arr, when: new Date(1e12 + i) } })); check(() => expect(() => { if (n % 4 == 0) throw new TypeError("bad " + n); }).to.throw(TypeError, /bad \d+/));
  check(() => expect(n / 3).to.be.closeTo(n / 3 + (n % 5 == 0 ? 0.2 : 0.001), 0.01)); check(() => expect([{ a: 1 }, { a: n % 3 }]).to.deep.include({ a: 2 })); check(() => expect(new Set(arr)).to.have.property("size").that.is.above(2)); check(() => expect(a).to.satisfy((v: any) => v !== undefined && v !== null, "defined"));
  check(() => assert.strictEqual(n % 7, i % 7, "n and i")); check(() => assert.deepEqual(arr.slice().sort(), arr.slice().sort())); check(() => assert.isAtMost(s.length, 11)); check(() => assert.sameDeepMembers([o.nested, { x: 1 }], [{ x: 1 }, { list: arr, when: new Date(1e12 + i) }])); check(() => assert.typeOf(a, ["number", "string", "boolean"][i % 3])); check(() => assert.oneOf(arr[0], [1, 2, 3, 4], "small")); check(() => assert.notInclude(s, "z")); check(() => assert.hasAllKeys(o.nested, ["list", "when"]));
  if (i % 4 == 0) { const p = prettyFormat({ a, o, m: new Map([[s, arr]]), f: check, sym: Symbol.for(s), big: 10n ** 20n, neg0: -0, re: /x+/g, err: new RangeError(s) }, i % 8 == 0 ? { min: true, maxDepth: 3 } : { indent: 1 + i % 3, maxDepth: 3 + i % 3, printFunctionName: false, escapeString: i % 16 == 0 }), q = prettyFormat(arr, { plugins: [plugins.Immutable], compareKeys: null as any, highlight: false }), l = inspect({ a, o, arr, s, d: new Date(86400000 * i), fn: check, set: new Set(arr), err: new Error(s), u8: new Uint8Array([1, 2, n]), w: new WeakMap() }, { truncate: 120 + i % 200, depth: 3, showHidden: false }); bytes += p.length + q.length + l.length; h = hash(h, p + q + l); }
}
console.log("failures per check", Array.from(fails, x => x || 0).join(" "));
console.log("passed", passed, "failed", failed, "bytes", bytes, "hash", h);
