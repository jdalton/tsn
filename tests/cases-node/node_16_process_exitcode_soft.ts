// Test process.exitCode: record the exit code on error without exiting immediately, then reset it to 0 at the end.
let failures = 0;

function check(name: string, ok: boolean): void {
  if (!ok) {
    failures++;
    process.exitCode = 2;
    console.log("FAIL " + name);
  } else {
    console.log("ok   " + name);
  }
}

console.log(process.exitCode === undefined);
check("one plus one", 1 + 1 === 2);
check("string compare", "a" < "b");
console.log(process.exitCode === undefined);
check("deliberately wrong", 2 * 2 === 5);
console.log(process.exitCode, failures);
if (typeof process.exitCode === "number" && process.exitCode > 0) console.log("would exit with " + process.exitCode);
process.exitCode = 0;
console.log(process.exitCode);
