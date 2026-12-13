// uuid 11.1.0 (first approach: compile the original library source): call v1/v4/v6/v7/parse/stringify/validate/version/v1ToV6/v6ToV1/NIL/MAX.
// All output is deterministic: random bytes, time, node, clockseq are all fixed here. (Following tsnative/upstream/t-uuid/main.ts, only changing to import from the package name)
import { v1, v4, v6, v7, parse, stringify, validate, version, v1ToV6, v6ToV1, NIL, MAX } from 'uuid';
const RND = new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
const NODE = new Uint8Array([0x01, 0x02, 0x03, 0x04, 0x05, 0x06]);
const MSECS = 1700000000000;

function rnd(): Uint8Array {
  return RND.slice();
}

// v1: all inputs given
const u1 = v1({ random: rnd(), msecs: MSECS, nsecs: 0, clockseq: 0x1234, node: NODE });
console.log('v1', u1);
console.log('v1 nsecs', v1({ random: rnd(), msecs: MSECS, nsecs: 9999, clockseq: 0x1234, node: NODE }));
// Not passing node/clockseq: derived from the bytes in random
console.log('v1 defaults', v1({ random: rnd(), msecs: MSECS, nsecs: 0 }));
// Write into a given buffer + offset
// Note: using the return value of this call (generic TBuf) fails to compile (see the REPORT.md gap "generic return value"), so only the side effects are used
const buf = new Uint8Array(20);
v1({ random: rnd(), msecs: MSECS, nsecs: 1, clockseq: 1, node: NODE }, buf, 4);
console.log('v1 buf', stringify(buf, 4), buf.length);
// Error-throwing paths: tsn-generated code hits a runtime trap directly at these places (see REPORT.md bug 1); removed in main.ts to allow byte-by-byte comparison

// v4: random must be given (otherwise it goes through native.randomUUID, which is nondeterministic)
const u4 = v4({ random: rnd() });
console.log('v4', u4, version(u4));
const b4 = new Uint8Array(16);
v4({ random: rnd() }, b4, 0);
console.log('v4 buf', stringify(b4));
console.log('v4 const', v4({ random: new Uint8Array(16).fill(0xff) }));
// Error-throwing paths: tsn-generated code hits a runtime trap directly at these places (see REPORT.md bug 1); removed in main.ts to allow byte-by-byte comparison

// v6 / v7
const u6 = v6({ random: rnd(), msecs: MSECS, nsecs: 0, clockseq: 0x1234, node: NODE });
console.log('v6', u6, version(u6));
const u7 = v7({ random: rnd(), msecs: MSECS, seq: 42 });
console.log('v7', u7, version(u7));
console.log('v7 seq0', v7({ random: rnd(), msecs: MSECS, seq: 0 }));

// parse / stringify / validate / version
const arr = parse(u1);
console.log('parse', arr.length, Array.from(arr).join(','));
console.log('stringify', stringify(arr), stringify(arr) === u1);
console.log('unsafeStringify off', stringify(parse(u1 + ''), 0));
for (const s of [u1, NIL, MAX, 'nope', '', u1.toUpperCase(), '00000000-0000-0000-0000-00000000000g']) {
  console.log('validate', JSON.stringify(s.slice(0, 8)), validate(s));
}
for (const s of [u1, u6, u7, NIL, MAX]) {
  console.log('version', s, version(s));
}
// Error-throwing paths: tsn-generated code hits a runtime trap directly at these places (see REPORT.md bug 1); removed in main.ts to allow byte-by-byte comparison

// v1ToV6 / v6ToV1 (both string and byte inputs)
console.log('v1ToV6 str', v1ToV6(u1));
console.log('v1ToV6 bytes', Array.from(v1ToV6(parse(u1))).join(','));
console.log('v6ToV1 str', v6ToV1(u6));
console.log('v6ToV1 bytes', Array.from(v6ToV1(parse(u6))).join(','));
console.log('roundtrip', v1ToV6(v6ToV1(u6)) === u6, v6ToV1(v1ToV6(u1)) === u1);


console.log('nil max', NIL, MAX, NIL === '00000000-0000-0000-0000-000000000000');
