// Performance of static reflection (the tsn side). The Node side is node.mjs (JSON.parse, a validator compiled by typebox).
import { parse, is, check, validate, typeInfo, type Int, type Min, type Max, type MinLength, type Format } from "tsn:reflect";
import { N, makeJson } from "./data.ts";
import { performance } from "node:perf_hooks";

type Pos = { kind: "point"; x: number; y: number } | { kind: "none" };
interface User {
  id: number & Int & Min<0>;
  name: string & MinLength<1>;
  email: string & Format<"email">;
  age: number & Int & Min<0> & Max<150>;
  score: number;
  active: boolean;
  role: "admin" | "user" | "guest";
  tags: string[];
  pos: Pos;
}

// Same structure, but the email format is not checked (to see the overhead beyond the regex)
type UserPlain = Omit<User, "email"> & { email: string };

const text = makeJson(N);
const ROUNDS = 10;
function time(name: string, f: () => number): void {
  let best = 1e18;
  let sum = 0;
  for (let r = 0; r < ROUNDS; r++) {
    const t0 = performance.now();
    sum += f();
    const t = performance.now() - t0;
    if (t < best) best = t;
  }
  console.log(name + " " + best.toFixed(2) + " ms（校验和 " + sum + "）");
}

time("JSON.parse（不检查，动态值）", () => (JSON.parse(text) as unknown[]).length);
time("JSON.parse(s) as User[]（不检查，按类型解码）", () => (JSON.parse(text) as User[]).length);
time("parse<User[]>（检查 + 取出）", () => parse<User[]>(text).length);
const v: unknown = JSON.parse(text);
time("is<User[]>（编出来的检查）", () => (is<User[]>(v) ? 1 : 0));
time("is<UserPlain[]>（同上，email 不查格式）", () => (is<UserPlain[]>(v) ? 1 : 0));
const info = typeInfo<User[]>();
time("check(typeInfo<User[]>)（库里解释 TypeInfo）", () => (check(info, v) ? 1 : 0));
time("validate（同上，返回错误列表）", () => validate(info, v).length);
