console.log("lazy evaluated");
export let value = 1;
export function bump(): number {
  value++;
  return value;
}
