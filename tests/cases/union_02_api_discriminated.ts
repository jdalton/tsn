// Tests discriminated unions: use a kind field to distinguish API results and dispatch statistics.
interface OkResult {
  kind: "ok";
  status: number;
  body: string;
}

interface ErrorResult {
  kind: "error";
  status: number;
  message: string;
}

interface RedirectResult {
  kind: "redirect";
  status: number;
  location: string;
}

type ApiResult = OkResult | ErrorResult | RedirectResult;

function parseResult(code: number, payload: string): ApiResult {
  if (code >= 200 && code < 300) {
    return { kind: "ok", status: code, body: payload };
  }
  if (code >= 300 && code < 400) {
    return { kind: "redirect", status: code, location: payload };
  }
  return { kind: "error", status: code, message: payload };
}

interface Sample {
  code: number;
  payload: string;
}

const samples: Sample[] = [
  { code: 200, payload: "created" },
  { code: 201, payload: "accepted" },
  { code: 301, payload: "/v2/items" },
  { code: 304, payload: "/v1/items" },
  { code: 400, payload: "bad request" },
  { code: 404, payload: "missing" },
  { code: 500, payload: "boom" },
  { code: 204, payload: "no-content" },
  { code: 200, payload: "ok" },
  { code: 302, payload: "/login" },
  { code: 422, payload: "invalid" },
  { code: 200, payload: "listed" },
];

let okCount = 0;
let errorCount = 0;
let redirectCount = 0;
let bodyChars = 0;
let errorChars = 0;
let redirectChars = 0;
let allValid = true;
for (const sample of samples) {
  if (sample.code < 200 || sample.code > 500) allValid = false;
  const result = parseResult(sample.code, sample.payload);
  switch (result.kind) {
    case "ok":
      okCount++;
      bodyChars += result.body.length;
      break;
    case "error":
      errorCount++;
      errorChars += result.message.length;
      break;
    case "redirect":
      redirectCount++;
      redirectChars += result.location.length;
      break;
  }
}
console.log("total", samples.length, "ok", okCount, "error", errorCount, "redirect", redirectCount);
console.log("bodyChars", bodyChars, "errorChars", errorChars, "redirectChars", redirectChars);
console.log("all-status-valid", allValid);
