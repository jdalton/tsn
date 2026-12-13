// Tests a rate limiter based on logical-window counting: requests are submitted with serial await; over the window limit they queue into the next window before being released.
interface RateRequest {
  id: string;
  cost: number;
}

const LIMIT = 3;
const WINDOW = 5;

let windowStart = 0;
let used = 0;
let allowed = 0;
let queued = 0;
let totalCost = 0;

function sleep(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(() => resolve(), ms);
  });
}

async function submit(request: RateRequest, arriveAt: number): Promise<void> {
  await sleep(0);
  while (arriveAt - windowStart >= WINDOW) {
    windowStart += WINDOW;
    used = 0;
  }
  totalCost += request.cost;
  if (used + request.cost <= LIMIT) {
    used += request.cost;
    allowed++;
    console.log("请求", request.id, "到达", arriveAt, "放行", "窗口用量", used + "/" + LIMIT);
    return;
  }
  const waitUntil = windowStart + WINDOW;
  await sleep(1);
  windowStart = waitUntil;
  used = request.cost;
  queued++;
  console.log("请求", request.id, "到达", arriveAt, "排队至", waitUntil, "放行", "窗口用量", used + "/" + LIMIT);
}

async function mainRateLimiter(): Promise<void> {
  const requests: RateRequest[] = [
    { id: "R1", cost: 1 },
    { id: "R2", cost: 2 },
    { id: "R3", cost: 1 },
    { id: "R4", cost: 1 },
    { id: "R5", cost: 2 },
    { id: "R6", cost: 1 },
    { id: "R7", cost: 1 },
  ];
  for (let i = 0; i < requests.length; i++) {
    await submit(requests[i], i * 2);
  }
  console.log("请求总数", requests.length, "窗口上限", LIMIT, "窗口长度", WINDOW);
  console.log("直接放行", allowed, "排队后放行", queued, "总成本", totalCost);
  console.log("最终窗口起点", windowStart, "窗口用量", used + "/" + LIMIT);
}

mainRateLimiter();
