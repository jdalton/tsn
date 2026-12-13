// Tests a middleware-style async handler chain: each handler can short-circuit or await next(), printing the actual path the request took.
interface ChainRequest {
  path: string;
  token: string;
  role: string;
}

interface ChainContext {
  request: ChainRequest;
  user: string;
  body: string;
  passed: string[];
}

type ChainHandler = (ctx: ChainContext, next: () => Promise<void>) => Promise<void>;

function pause(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(() => resolve(), ms);
  });
}

const auth: ChainHandler = async (ctx, next) => {
  await pause(1);
  ctx.passed.push("auth");
  if (ctx.request.token === "") {
    ctx.body = "401";
    console.log("auth 短路: 缺少令牌");
    return;
  }
  ctx.user = "user-" + ctx.request.token;
  console.log("auth 通过", ctx.user);
  await next();
};

const rateLimit: ChainHandler = async (ctx, next) => {
  await pause(2);
  ctx.passed.push("rate");
  if (ctx.request.path === "/slow") {
    ctx.body = "429";
    console.log("rate 短路: 请求过慢");
    return;
  }
  console.log("rate 通过");
  await next();
};

const permission: ChainHandler = async (ctx, next) => {
  await pause(3);
  ctx.passed.push("permission");
  if (ctx.request.path === "/admin" && ctx.request.role !== "admin") {
    ctx.body = "403";
    console.log("permission 短路: 角色不足", ctx.request.role);
    return;
  }
  console.log("permission 通过", ctx.request.role);
  await next();
};

const audit: ChainHandler = async (ctx, next) => {
  await pause(4);
  ctx.passed.push("audit");
  console.log("audit 记录", ctx.request.path, ctx.user);
  await next();
};

async function runChain(handlers: ChainHandler[], ctx: ChainContext): Promise<void> {
  async function dispatch(index: number): Promise<void> {
    if (index >= handlers.length) return;
    await handlers[index](ctx, () => dispatch(index + 1));
  }
  await dispatch(0);
}

async function mainHandlerChain(): Promise<void> {
  const handlers: ChainHandler[] = [auth, rateLimit, permission, audit];
  const requests: ChainRequest[] = [
    { path: "/profile", token: "", role: "user" },
    { path: "/slow", token: "t1", role: "user" },
    { path: "/admin", token: "t2", role: "guest" },
    { path: "/admin", token: "t3", role: "admin" },
  ];
  let accepted = 0;
  let rejected = 0;
  for (const request of requests) {
    const ctx: ChainContext = { request, user: "", body: "200", passed: [] };
    await runChain(handlers, ctx);
    if (ctx.body === "200") accepted++;
    else rejected++;
    console.log("请求", request.path, "结果", ctx.body, "用户", ctx.user, "链路", ctx.passed.join(">"));
  }
  console.log("请求总数", requests.length, "通过", accepted, "拒绝", rejected);
}

mainHandlerChain();
