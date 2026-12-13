// tsn-build-env: TSN_STRICT_UNSUPPORTED=0
// A count the language rejects (repeat: negative / infinite; padStart / padEnd: a length over V8's maximum) throws a RangeError
// that the program can catch. It used to end the process instead (rt/tsn_str.h printed the message and called exit(1)), so a
// program with a try/catch around it never reached its handler. The message is Node's too.
// The build env above selects the product build mode: with the suite's TSN_STRICT_UNSUPPORTED=1 the compiler drops the exception
// check after a runtime call in some lowerings (docs/bugs.md, "runtime error not caught in strict mode"), which is a separate bug.
const s: any = "ab"; // a dynamic value: takes the same runtime function
function r1(): string { try { return "r1 " + "ab".repeat(-1); } catch (e) { return "r1 " + (e as Error).name + ": " + (e as Error).message; } }
function r2(): string { try { return "r2 " + "ab".repeat(-1.5); } catch (e) { return "r2 " + (e as Error).name + ": " + (e as Error).message; } }
function r3(): string { try { return "r3 " + "ab".repeat(-Infinity); } catch (e) { return "r3 " + (e as Error).name + ": " + (e as Error).message; } }
function r4(): string { try { return "r4 " + s.repeat(2147483648); } catch (e) { return "r4 " + (e as Error).name + ": " + (e as Error).message; } }
function p1(): string { try { return "p1 " + "ab".padStart(4294967296, "xy"); } catch (e) { return "p1 " + (e as Error).name + ": " + (e as Error).message; } }
function p2(): string { try { return "p2 " + "ab".padEnd(1e21); } catch (e) { return "p2 " + (e as Error).name + ": " + (e as Error).message; } }
console.log(r1());
console.log(r2());
console.log(r3());
console.log(r4());
console.log(p1());
console.log(p2());
// still fine: a count inside the range works, and a fraction is truncated
console.log("ab".repeat(2.9), "ab".padStart(5, "12"), "ab".padEnd(5));
