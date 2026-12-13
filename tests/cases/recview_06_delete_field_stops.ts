// tsn-expect-stop: deleting key "a"
// (was tests/cases-reject/valrec_r02, refused at compile time.) Deleting a declared field through a dictionary view of the object: the
// struct cannot represent a missing required field, so it stops explicitly instead of silently keeping it.
function bump(d: Record<string, number>, k: string): void {
  delete d[k];
}
const keep = { a: 1, b: 2 };
const view: Record<string, number> = keep;
delete view.zz;
console.log(keep.a, Object.keys(view).length);
bump(view, "a");
