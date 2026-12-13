// Test return exiting directly inside a switch branch, default as a fallback, and multiple cases falling through to a shared return.
function httpClass(code: number): string {
  switch (code) {
    case 200:
    case 201:
    case 204:
      return "ok";
    case 301:
    case 302:
      return "redirect";
    case 400:
    case 401:
    case 403:
      return "client";
    case 500:
    case 503:
      return "server";
    default:
      return "other";
  }
}

function retryDelay(kind: string, attempt: number): number {
  switch (kind) {
    case "server":
    case "network":
      return attempt * 10;
    case "redirect":
      return attempt * 25 + 5;
    case "client":
      return -1;
    default:
      return 0;
  }
}

const codes = [200, 204, 302, 401, 500, 503, 418, 301, 403, 201];
let ok = 0;
let redirect = 0;
let client = 0;
let server = 0;
let other = 0;
let delaySum = 0;
let trace = "";
for (let i = 0; i < codes.length; i++) {
  const kind = httpClass(codes[i]);
  trace += codes[i] + ":" + kind + ";";
  if (kind === "ok") {
    ok++;
  } else if (kind === "redirect") {
    redirect++;
  } else if (kind === "client") {
    client++;
  } else if (kind === "server") {
    server++;
  } else {
    other++;
  }
  delaySum += retryDelay(kind === "ok" ? "none" : kind, i + 1);
}
console.log("trace", trace);
console.log("ok", ok, "redirect", redirect, "client", client, "server", server, "other", other);
console.log("delaySum", delaySum);

function firstServer(list: number[]): number {
  for (const code of list) {
    switch (httpClass(code)) {
      case "server":
        return code;
      case "other":
        continue;
    }
  }
  return -1;
}
console.log("firstServer", firstServer([200, 403, 503, 500]));
console.log("noneServer", firstServer([200, 418, 302]));
