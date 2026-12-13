// Test passing a string as the pattern to match/search/matchAll, and using ?. on possibly-null match results.
const log = "GET /api/users/42?verbose=1 200 13ms";

console.log(log.match("\\d+")?.[0], log.match("/api/(\\w+)")?.[1], log.match("POST")?.[0]);
console.log(log.search("\\?"), log.search("users"), log.search("^GET"), log.search("xyz"));
console.log([...log.matchAll(/\d+/g)].map((m) => m[0]).join(","));
console.log("a.b.c".match(".")![0], "a.b.c".search("."), "a+b".match("\\+")!.index);

function status(line: string): number {
  return Number(line.match(/ (\d{3}) /)?.[1] ?? "0");
}
console.log(status(log), status("no status here"));

function userId(line: string): string {
  const m = line.match(/\/users\/(?<id>\d+)/);
  return m?.groups?.id ?? "anonymous";
}
console.log(userId(log), userId("GET /api/health 200"));

const m = log.match(/(\d+)ms$/);
console.log(m?.index, m?.length, m?.[1], m?.input === log, m?.[2], m?.groups === undefined);
const none = log.match(/(\d+)s$/);
console.log(none?.index, none?.length, none?.[1], none === null, none?.input, none?.groups?.x);
console.log(log.match(/users/)?.index ?? -1, log.match(/admins/)?.index ?? -1, (log.match(/\d+/g)?.length ?? 0) + 1);
const verb = /^(GET|POST|PUT|DELETE)\b/.exec(log)?.[1] ?? "?";
console.log(verb, /^(PATCH)\b/.exec(log)?.[1] ?? "?");
