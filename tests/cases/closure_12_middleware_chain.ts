// Test a middleware chain: each middleware is a function value, sharing a context and supporting early short-circuiting.
interface Context {
  id: number;
  value: number;
  stages: string;
  blocked: boolean;
}

type Middleware = (ctx: Context) => void;

function makeAuth(required: number): Middleware {
  return (ctx: Context): void => {
    if (ctx.value < required) {
      ctx.blocked = true;
      ctx.stages += "auth-deny";
    } else {
      ctx.value -= required;
      ctx.stages += "auth";
    }
  };
}

function makeScale(factor: number, cap: number): Middleware {
  return (ctx: Context): void => {
    ctx.value *= factor;
    if (ctx.value > cap) ctx.value = cap;
    ctx.stages += ":scale";
  };
}

function makeStamp(label: string): Middleware {
  return (ctx: Context): void => {
    ctx.value += label.length;
    ctx.stages += ":" + label;
  };
}

function runChain(chain: Middleware[], ctx: Context): boolean {
  for (const mw of chain) {
    if (ctx.blocked) break;
    mw(ctx);
  }
  return !ctx.blocked;
}

const chain: Middleware[] = [makeAuth(5), makeScale(3, 90), makeStamp("done")];
let accepted = 0;
let denied = 0;
let sum = 0;
let max = 0;
const traces: string[] = [];
for (let i = 1; i <= 20; i++) {
  const ctx: Context = { id: i, value: (i * 4) % 13, stages: "", blocked: false };
  if (runChain(chain, ctx)) {
    accepted++;
    sum += ctx.value;
    if (ctx.value > max) max = ctx.value;
  } else {
    denied++;
  }
  if (i <= 3) traces.push(String(ctx.id) + "=" + ctx.stages + ":" + String(ctx.value));
}
console.log("accepted", accepted, "denied", denied, "sum", sum, "max", max);
console.log("traces", traces.join("|"));
console.log("allHandled", accepted + denied === 20);
