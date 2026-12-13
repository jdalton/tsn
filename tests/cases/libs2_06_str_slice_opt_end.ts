// An optional numeric argument to a string method is given as number | undefined (hono's getPath: url.slice(start, end))
function cut(url: string, q: number) {
  const end = q === -1 ? undefined : q;
  return [url.slice(2, end), url.substring(1, end), url.slice(end)];
}
console.log(cut("abcdef", -1).join("|"), cut("abcdef", 4).join("|"));
