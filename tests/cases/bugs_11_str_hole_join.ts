// docs/bugs.md (w-libsa): holes left in a string[] by writing past the end / growing .length, then join (segfaulted).
const a: string[] = []; a[2] = "x"; console.log(a.join(","), a.length, JSON.stringify(a.join("-")));
const b: string[] = ["p"]; b.length = 3; console.log(b.join(","), b.join());
const c: string[] = ["q"]; c[3] = "r"; console.log(c.join("|"), c.length);
