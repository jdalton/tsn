export {};

// A small loop input does not bound a reset later in the same iteration.
// The second increment rounds back to 2^53. The following decrement and
// out-of-bounds property lookup must see the rounded intermediate value.
function walk(a: any, start: any, limit: any) {
  let j: any = start, k = 0;
  for (let i = 0; i < limit; i++) {
    if ((i & 1) === 0) j = 9007199254740991 - (i & 1);
    j++; j++; j--;
    k += a[j] | 0;
  }
  return [j, k].join(",");
}

function down(a: any, start: any, limit: any) {
  let j: any = start, k = 0;
  for (let i = 0; i < limit; i++) {
    if ((i & 1) === 0) j = -9007199254740991 + (i & 1);
    j--; j--; j++;
    k += a[j] | 0;
  }
  return [j, k].join(",");
}

const arr: any = JSON.parse("[1,2,3,4]");
arr["9007199254740991"] = 10;
arr["9007199254740992"] = 20;
arr["-9007199254740991"] = 30;
arr["-9007199254740992"] = 40;

// Keep tagged inputs and avoid inlining the loops.
const steps = [walk, down];
for (const start of [0, "0", -0, 0.5, 0n]) {
  for (const step of steps) console.log(step(arr, start, Number("1")));
}
