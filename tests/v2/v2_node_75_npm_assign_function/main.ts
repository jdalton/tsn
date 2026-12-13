import { run } from "fnassign";
console.log(run());
// and in TypeScript (the checker refuses it, JavaScript does not)
function pick(x: number): string {
  // @ts-ignore
  pick = other;
  return pick(x);
}
function other(x: number): string { return "other " + x; }
const before = pick;
console.log(pick(1), pick(2), pick === other, before === pick);
{
  function local(): number { return 1; }
  console.log(local());
  // @ts-ignore
  local = () => 2;
  console.log(local());
}
const outer = (): string => {
  const use = (): string => nested();
  function nested(): string { return "declared"; }
  const a = use();
  // @ts-ignore
  nested = () => "assigned";
  return a + " " + use() + " " + nested();
};
console.log(outer());
function counter(): number { return 1; }
// @ts-ignore
counter += 1;
console.log(typeof counter);
function des(): number { return 1; }
// @ts-ignore
({ des } = { des: () => 7 });
console.log(des());
function loop(): number { return 1; }
// @ts-ignore
for (loop of [() => 3, () => 4]) console.log(loop());
// @ts-ignore
console.log(loop.call(null));
