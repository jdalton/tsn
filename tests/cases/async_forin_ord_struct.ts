// docs/bugs.md (w-escape): for-in over a fixed-field object with a recorded key order (written out of declaration order) inside an
// async function: the ordered-keys loop's body was not a block, which the state machine's scope reader refused (TSN9001).
interface R { auth: number; env?: string; source?: string }
async function main() {
  await Promise.resolve(1);
  const manual: R = { source: "manual", auth: 1 };
  for (const k in manual) console.log(k, JSON.stringify(manual[k as keyof R]));
}
main();
