// forEach on a dynamic value, with the callback returning void: the non-array branch must report explicitly (the generated C was once `(void){0}`, which failed to compile)
function walk(value: any, out: string[]): void {
  if (Array.isArray(value)) {
    value.forEach((v: any) => walk(v, out));
  } else {
    out.push(String(value));
  }
}
const out: string[] = [];
walk([1, [2, 3], "x"], out);
console.log(out.join(","));
const v: any = [4, 5];
