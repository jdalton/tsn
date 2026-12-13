// TypeScript port of the parts of Node's test/common/index.js (v24.22.2) that the selected tests use.
// It is compiled together with every translated test (by tsn and by `node --experimental-strip-types`).
// Deliberate simplifications (documented in README.md):
//  - mustNotCall() does not report the call site (Node uses util.getCallSites()).
//  - mustNotMutateObjectDeep() returns its argument unchanged (Node wraps it in a Proxy that asserts on mutation).
//  - Platform/build flags are constants for a release build of Node on Linux x64.
// Types are deliberately loose (any): the original is untyped JavaScript.
// Named imports (rather than assert.x(...)) because tsn supports those; behaviour is the same.
import { fail, throws } from 'node:assert';
import { inspect } from 'node:util';

export const isWindows = process.platform === 'win32';
export const isSunOS = process.platform === 'sunos';
export const isFreeBSD = process.platform === 'freebsd';
export const isOpenBSD = process.platform === 'openbsd';
export const isLinux = process.platform === 'linux';
export const isMacOS = process.platform === 'darwin';
export const isAIX = false;
export const isIBMi = false;
export const isDebug = false;
export const isASan = false;
export const hasCrypto = true;
export const hasIntl = true;
export const hasInspector = false;
export const enoughTestMem = true;
export const isInsideDirWithUnusualChars = false;

const noop = () => {};

// true in the faithful shim used for the reported results. The runner's informational "relaxed" variant replaces it with
// false: mustCall*() then registers no process 'exit' listener, i.e. call counts are NOT verified (tsn has no 'exit' event yet).
export const VERIFY_AT_EXIT = true;

// name is computed only when a mismatch is reported (the original computes it eagerly; tsn cannot read .name of an untyped function).
interface CallContext { exact?: number; minimum?: number; actual: number; fn: any; messageSegment: string }
const mustCallChecks: CallContext[] = [];

function runCallChecks(exitCode: number) {
  if (exitCode !== 0) return;
  const failed = mustCallChecks.filter((context) => {
    if (context.minimum !== undefined) {
      context.messageSegment = `at least ${context.minimum}`;
      return context.actual < context.minimum;
    }
    context.messageSegment = `exactly ${context.exact}`;
    return context.actual !== context.exact;
  });
  failed.forEach((context) => {
    console.log(`Mismatched ${context.fn.name || '<anonymous>'} function calls. Expected ${context.messageSegment}, actual ${context.actual}.`);
  });
  if (failed.length) process.exit(1);
}

function mustCallInner(fn: any, criteria: any, field: string): any {
  if (typeof fn === 'number') {
    criteria = fn;
    fn = noop;
  } else if (fn === undefined) {
    fn = noop;
  }
  if (criteria === undefined) criteria = 1;
  if (typeof criteria !== 'number') throw new TypeError(`Invalid ${field} value: ${criteria}`);
  const context: CallContext = { actual: 0, fn, messageSegment: '' };
  if (field === 'minimum') context.minimum = criteria; else context.exact = criteria;
  if (VERIFY_AT_EXIT && mustCallChecks.length === 0) process.on('exit', runCallChecks);
  mustCallChecks.push(context);
  const f: AnyFn = fn;
  return function(this: any, ...args: any[]) {
    context.actual++;
    return f.apply(this, args);
  };
}

type AnyFn = (...args: any[]) => any;

export function mustCall<T extends AnyFn>(fn: T, exact?: number): T;
export function mustCall(exact?: number): () => void;
export function mustCall(fn?: any, exact?: any): any {
  return mustCallInner(fn, exact, 'exact');
}

export function mustCallAtLeast<T extends AnyFn>(fn: T, minimum?: number): T;
export function mustCallAtLeast(minimum?: number): () => void;
export function mustCallAtLeast(fn?: any, minimum?: any): any {
  return mustCallInner(fn, minimum, 'minimum');
}

export function mustSucceed(fn?: AnyFn, exact?: number): (err: any, ...args: any[]) => any {
  return mustCall(function(this: any, err: any, ...args: any[]) {
    // The original calls assert.ifError(err), which throws an AssertionError wrapping err; tsn lacks ifError, and the
    // difference is only visible in the failure message.
    if (err !== null && err !== undefined) throw err;
    if (typeof fn === 'function') return fn.apply(this, args);
  }, exact);
}

export function mustNotCall(msg?: any): (...args: any[]) => any {
  return function mustNotCall(...args: any[]) {
    const argsInfo = args.length > 0 ? `\ncalled with arguments: ${args.map((arg) => inspect(arg)).join(', ')}` : '';
    fail(`${msg || 'function should not have been called'}` + argsInfo);
  };
}

export function mustNotMutateObjectDeep(original: any): any {
  return original;
}

export function printSkipMessage(msg: any) {
  console.log(`1..0 # Skipped: ${msg}`);
}

export function skip(msg?: any): never {
  printSkipMessage(msg);
  process.exit(0);
}

export function skipIf32Bits() {}
export function canCreateSymLink(): boolean { return true; }  // non-Windows: always true in the original
export function allowGlobals(...allowlist: any[]) {}

export function platformTimeout(ms: any): any {
  return ms;
}

export function expectsError(validator: any, exact?: number): (...args: any[]) => any {
  return mustCall((...args: any[]) => {
    if (args.length !== 1) {
      fail(`Expected one argument, got ${inspect(args)}`);
    }
    const error = args.pop();
    // original: assert.strictEqual(Object.prototype.propertyIsEnumerable.call(error, 'message'), false); written as a comparison because tsn's strictEqual needs typed operands
    // and tsn cannot call Object.prototype methods through .call
    if (error.propertyIsEnumerable('message') !== false) fail('error.message should not be enumerable');
    throws(() => { throw error; }, validator);
    return true;
  }, exact);
}

function expectWarningInner(name: string, expected: any, code: any): any {
  if (typeof expected === 'string') {
    expected = [[expected, code]];
  } else if (!Array.isArray(expected)) {
    expected = Object.entries(expected).map(([a, b]) => [b, a]);
  } else if (expected.length !== 0 && !Array.isArray(expected[0])) {
    expected = [[expected[0], expected[1]]];
  }
  if (name === 'DeprecationWarning') {
    expected.forEach(([_, code]: any) => { if (!code) fail(`Missing deprecation code: ${expected}`); });
  }
  return mustCall((warning: any) => {
    const expectedProperties = expected.shift();
    if (!expectedProperties) {
      fail(`Unexpected extra warning received: ${warning}`);
    }
    const [message, code] = expectedProperties;
    // original: assert.strictEqual / assert.match; plain comparisons because tsn's strictEqual needs typed operands
    if (warning.name !== name) fail(`warning name ${warning.name} !== ${name}`);
    if (typeof message === 'string') {
      if (warning.message !== message) fail(`warning message ${warning.message} !== ${message}`);
    } else {
      if (!message.test(warning.message)) fail(`warning message ${warning.message} does not match ${message}`);
    }
    if (warning.code !== code) fail(`warning code ${warning.code} !== ${code}`);
  }, expected.length);
}

let catchWarning: any;

export function expectWarning(nameOrMap: any, expected?: any, code?: any) {
  if (catchWarning === undefined) {
    catchWarning = {};
    process.on('warning', (warning: any) => {
      if (!catchWarning[warning.name]) {
        throw new TypeError(`"${warning.name}" was triggered without being expected.\n` + inspect(warning));
      }
      catchWarning[warning.name](warning);
    });
  }
  if (typeof nameOrMap === 'string') {
    catchWarning[nameOrMap] = expectWarningInner(nameOrMap, expected, code);
  } else {
    Object.keys(nameOrMap).forEach((name) => {
      catchWarning[name] = expectWarningInner(name, nameOrMap[name], undefined);
    });
  }
}

export function getArrayBufferViews(buf: any): any[] {
  const { buffer, byteOffset, byteLength } = buf;
  const out: any[] = [];
  const arrayBufferViews: any[] = [
    Int8Array, Uint8Array, Uint8ClampedArray, Int16Array, Uint16Array, Int32Array, Uint32Array,
    Float16Array, Float32Array, Float64Array, BigInt64Array, BigUint64Array, DataView,
  ];
  for (const type of arrayBufferViews) {
    const { BYTES_PER_ELEMENT = 1 } = type;
    if (byteLength % BYTES_PER_ELEMENT === 0) {
      out.push(new type(buffer, byteOffset, byteLength / BYTES_PER_ELEMENT));
    }
  }
  return out;
}

export function getBufferSources(buf: any): any[] {
  return [...getArrayBufferViews(buf), new Uint8Array(buf).buffer];
}

export function invalidArgTypeHelper(input: any): string {
  if (input == null) {
    return ` Received ${input}`;
  }
  if (typeof input === 'function') {
    return ` Received function ${input.name}`;
  }
  if (typeof input === 'object') {
    const name = input.constructor?.name;
    if (typeof name === 'string' && name !== '') {
      return ` Received an instance of ${name}`;
    }
    return ` Received ${inspect(input, { depth: -1 })}`;
  }
  let inspected = inspect(input, { colors: false });
  // Faithful to the original, which calls inspected.slice(inspected, 0, 25) (an empty string).
  if (inspected.length > 28) { inspected = `${inspected.slice(0, 0)}...`; }
  return ` Received type ${typeof input} (${inspected})`;
}
