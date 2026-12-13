function g(b: boolean, c: boolean) {
  const v: string | null | undefined = c ? "x" : b ? undefined : null;
  console.log(v === undefined ? "U" : v === null ? "N" : v);
}
g(true, false); g(false, false); g(true, true);
