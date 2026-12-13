// Retries like a coding assistant: on 503 / 429 wait a bit and retry, giving up when the attempts are exhausted.
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

interface Ok {
  ok: boolean;
  attempts: number;
}

interface ApiError {
  error: { message: string };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

async function requestWithRetry(url: string, maxAttempts: number, log: string[]): Promise<Ok> {
  let delay = 5;
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (res.ok) return (await res.json()) as Ok;
    const body = (await res.json()) as ApiError;
    log.push(attempt + ":" + res.status + ":" + body.error.message);
    const retryable = res.status === 429 || res.status >= 500;
    if (!retryable || attempt >= maxAttempts) throw new HttpError(res.status, body.error.message);
    const retryAfter = res.headers.get("retry-after");
    await sleep(retryAfter !== null ? Number(retryAfter) * 1000 + delay : delay);
    delay *= 2;
  }
}

async function main(): Promise<void> {
  const log: string[] = [];
  const key = "k" + process.pid;
  const r1 = await requestWithRetry(base + "/flaky?key=" + key + "a&fail=2", 5, log);
  console.log(r1.ok, r1.attempts, log.join(" | "));

  const log2: string[] = [];
  try {
    await requestWithRetry(base + "/flaky?key=" + key + "b&fail=10", 3, log2);
    console.log("no error?");
  } catch (e) {
    if (e instanceof HttpError) console.log(e.name, e.status, e.message, log2.length);
  }

  // 429 is also retried; ones like 400 are not.
  const log3: string[] = [];
  const r3 = await requestWithRetry(base + "/flaky?key=" + key + "c&fail=1&status=429", 3, log3);
  console.log(r3.attempts, log3.join(" | "));
  const log4: string[] = [];
  try {
    await requestWithRetry(base + "/flaky?key=" + key + "d&fail=5&status=400", 3, log4);
  } catch (e) {
    if (e instanceof HttpError) console.log(e.status, log4.length);
  }
}

main();
