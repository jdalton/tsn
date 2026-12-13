// mini-agent: a mini coding assistant (command line).
// Sends streaming requests (SSE) to an OpenAI-compatible /chat/completions, printing text to the terminal as it arrives;
// when the model wants to call a tool it executes it (read_file / write_file / list_dir / bash) and sends the result back, until the model gives the final answer.
//
//   node --experimental-strip-types main.ts [-p "question"] [--model name] [--base-url url] [--max-turns n]
//   Env vars: MINI_BASE_URL (default https://api.openai.com/v1), MINI_MODEL, MINI_API_KEY (falls back to OPENAI_API_KEY)
//
// Without -p it's interactive mode: one question per line, conversation history kept; empty lines are skipped, /reset clears history, /exit quits.
// Ctrl-C: if a request is running, abort it (AbortController); otherwise exit.

import { spawn } from "node:child_process";
import * as fs from "node:fs";
import * as path from "node:path";
import * as readline from "node:readline";

// ───────────────────────────── messages and interfaces ─────────────────────────────

interface ToolCall {
  id: string;
  type: "function";
  function: { name: string; arguments: string };
}

interface SystemMessage {
  role: "system";
  content: string;
}
interface UserMessage {
  role: "user";
  content: string;
}
interface AssistantMessage {
  role: "assistant";
  content: string | null;
  tool_calls?: ToolCall[];
}
interface ToolMessage {
  role: "tool";
  tool_call_id: string;
  content: string;
}
type Message = SystemMessage | UserMessage | AssistantMessage | ToolMessage;

// one chunk of a streaming response (only the fields we use)
interface ToolCallDelta {
  index: number;
  id?: string;
  type?: "function";
  function?: { name?: string; arguments?: string };
}
interface ChatChunk {
  id?: string;
  choices: { index: number; delta: { role?: string; content?: string | null; tool_calls?: ToolCallDelta[] }; finish_reason: string | null }[];
  usage?: { prompt_tokens: number; completion_tokens: number } | null;
}

interface Usage {
  input: number;
  output: number;
}

interface Config {
  baseUrl: string;
  model: string;
  apiKey: string;
  prompt: string | undefined;
  maxTurns: number;
  cwd: string;
}

// ───────────────────────────── tools ─────────────────────────────

interface ParamSpec {
  type: "string" | "number";
  description: string;
}

interface ToolResult {
  output: string;
  isError: boolean;
}

interface ToolContext {
  cwd: string;
  signal: AbortSignal;
}

type ToolArgs = Record<string, unknown>;

interface Tool {
  name: string;
  description: string;
  params: Record<string, ParamSpec>;
  required: string[];
  execute(args: ToolArgs, ctx: ToolContext): Promise<ToolResult>;
}

class ToolError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ToolError";
  }
}

function stringArg(args: ToolArgs, key: string): string {
  const v = args[key];
  if (typeof v !== "string") throw new ToolError(`参数 ${key} 必须是字符串`);
  return v;
}

function optionalNumber(args: ToolArgs, key: string, fallback: number): number {
  const v = args[key];
  if (v === undefined || v === null) return fallback;
  if (typeof v !== "number" || !Number.isFinite(v)) throw new ToolError(`参数 ${key} 必须是数字`);
  return v;
}

function resolveIn(cwd: string, p: string): string {
  return path.isAbsolute(p) ? p : path.resolve(cwd, p);
}

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return text.slice(0, max) + `\n…（还有 ${text.length - max} 个字符没显示）`;
}

const readFileTool: Tool = {
  name: "read_file",
  description: "读一个文本文件，返回带行号的内容",
  params: { path: { type: "string", description: "文件路径" } },
  required: ["path"],
  async execute(args, ctx) {
    const file = resolveIn(ctx.cwd, stringArg(args, "path"));
    const text = fs.readFileSync(file, "utf8");
    const lines = text.split("\n");
    if (lines.length > 0 && lines[lines.length - 1] === "") lines.pop();
    const numbered = lines.map((line, i) => `${String(i + 1).padStart(4, " ")}  ${line}`);
    return { output: truncate(numbered.join("\n"), 8000), isError: false };
  },
};

const writeFileTool: Tool = {
  name: "write_file",
  description: "写一个文件（目录不存在就建），覆盖原有内容",
  params: {
    path: { type: "string", description: "文件路径" },
    content: { type: "string", description: "文件内容" },
  },
  required: ["path", "content"],
  async execute(args, ctx) {
    const file = resolveIn(ctx.cwd, stringArg(args, "path"));
    const content = stringArg(args, "content");
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
    return { output: `写入 ${path.relative(ctx.cwd, file)}：${Buffer.byteLength(content)} 字节`, isError: false };
  },
};

const listDirTool: Tool = {
  name: "list_dir",
  description: "列出目录里的文件（目录名后面带 /）",
  params: { path: { type: "string", description: "目录路径，默认当前目录" } },
  required: [],
  async execute(args, ctx) {
    const raw = args["path"];
    const dir = resolveIn(ctx.cwd, typeof raw === "string" ? raw : ".");
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    const names = entries.map((e) => (e.isDirectory() ? e.name + "/" : e.name)).sort();
    return { output: names.length === 0 ? "（空目录）" : names.join("\n"), isError: false };
  },
};

const bashTool: Tool = {
  name: "bash",
  description: "用 bash 执行一条命令，返回标准输出和标准错误",
  params: {
    command: { type: "string", description: "要执行的命令" },
    timeout: { type: "number", description: "超时秒数，默认 30" },
  },
  required: ["command"],
  execute(args, ctx) {
    const command = stringArg(args, "command");
    const timeoutMs = optionalNumber(args, "timeout", 30) * 1000;
    return runCommand(command, ctx, timeoutMs);
  },
};

function runCommand(command: string, ctx: ToolContext, timeoutMs: number): Promise<ToolResult> {
  return new Promise<ToolResult>((resolve) => {
    const child = spawn("bash", ["-c", command], { cwd: ctx.cwd, stdio: ["ignore", "pipe", "pipe"] });
    let output = "";
    let reason: "timeout" | "aborted" | null = null;
    child.stdout.on("data", (d: Buffer) => {
      output += d.toString();
    });
    child.stderr.on("data", (d: Buffer) => {
      output += d.toString();
    });
    const kill = (why: "timeout" | "aborted") => {
      if (reason === null) {
        reason = why;
        child.kill("SIGKILL");
      }
    };
    const timer = setTimeout(() => kill("timeout"), timeoutMs);
    const onAbort = () => kill("aborted");
    ctx.signal.addEventListener("abort", onAbort);
    child.on("error", (err: Error) => {
      clearTimeout(timer);
      ctx.signal.removeEventListener("abort", onAbort);
      resolve({ output: `启动失败：${err.message}`, isError: true });
    });
    child.on("close", (code: number | null) => {
      clearTimeout(timer);
      ctx.signal.removeEventListener("abort", onAbort);
      let text = truncate(output, 8000);
      if (reason === "timeout") text += `\n（超过 ${timeoutMs / 1000} 秒，已终止）`;
      else if (reason === "aborted") text += "\n（已中断）";
      else if (code !== 0) text += `\n（退出码 ${code}）`;
      resolve({ output: text, isError: reason !== null || code !== 0 });
    });
  });
}

const TOOLS: Tool[] = [readFileTool, writeFileTool, listDirTool, bashTool];

function toolSchemas(tools: Tool[]): object[] {
  return tools.map((t) => ({
    type: "function",
    function: {
      name: t.name,
      description: t.description,
      parameters: { type: "object", properties: t.params, required: t.required },
    },
  }));
}

// ───────────────────────────── events ─────────────────────────────

type AgentEvent =
  | { type: "text"; delta: string }
  | { type: "tool_start"; name: string; args: string }
  | { type: "tool_end"; name: string; result: ToolResult }
  | { type: "turn_end"; usage: Usage };

type Listener<E> = (event: E) => void;

class Emitter<E extends { type: string }> {
  private listeners: Listener<E>[] = [];

  subscribe(fn: Listener<E>): () => void {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }

  emit(event: E): void {
    for (const l of this.listeners) l(event);
  }
}

// ───────────────────────────── API call ─────────────────────────────

class ApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

// split the body into data lines per SSE (handles half-lines split across chunks and \r\n)
async function* sseData(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let nl = buffer.indexOf("\n");
      while (nl >= 0) {
        const line = buffer.slice(0, nl).replace(/\r$/, "");
        buffer = buffer.slice(nl + 1);
        if (line.startsWith("data:")) yield line.slice(5).trimStart();
        nl = buffer.indexOf("\n");
      }
    }
  } finally {
    reader.releaseLock();
  }
}

interface Completion {
  message: AssistantMessage;
  finishReason: string;
  usage: Usage;
}

class ChatClient {
  private readonly config: Config;

  constructor(config: Config) {
    this.config = config;
  }

  async complete(messages: Message[], tools: Tool[], signal: AbortSignal, onText: (t: string) => void): Promise<Completion> {
    const res = await fetch(this.config.baseUrl.replace(/\/+$/, "") + "/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify({
        model: this.config.model,
        stream: true,
        stream_options: { include_usage: true },
        messages,
        tools: toolSchemas(tools),
      }),
      signal,
    });
    if (!res.ok) throw new ApiError(res.status, await errorMessage(res));
    if (res.body === null) throw new ApiError(res.status, "回应没有正文");

    let content = "";
    let finishReason = "";
    const calls: ToolCall[] = [];
    const usage: Usage = { input: 0, output: 0 };
    for await (const data of sseData(res.body)) {
      if (data === "[DONE]") break;
      const chunk = JSON.parse(data) as ChatChunk;
      if (chunk.usage) {
        usage.input = chunk.usage.prompt_tokens;
        usage.output = chunk.usage.completion_tokens;
      }
      const choice = chunk.choices[0];
      if (choice === undefined) continue;
      const delta = choice.delta;
      if (typeof delta.content === "string" && delta.content.length > 0) {
        content += delta.content;
        onText(delta.content);
      }
      for (const d of delta.tool_calls ?? []) {
        let call = calls[d.index];
        if (call === undefined) {
          call = { id: "", type: "function", function: { name: "", arguments: "" } };
          calls[d.index] = call;
        }
        if (d.id) call.id = d.id;
        if (d.function?.name) call.function.name += d.function.name;
        if (d.function?.arguments) call.function.arguments += d.function.arguments;
      }
      if (choice.finish_reason) finishReason = choice.finish_reason;
    }
    const message: AssistantMessage = { role: "assistant", content: content.length > 0 ? content : null };
    if (calls.length > 0) message.tool_calls = calls;
    return { message, finishReason, usage };
  }
}

async function errorMessage(res: Response): Promise<string> {
  const text = await res.text();
  try {
    const body = JSON.parse(text) as { error?: { message?: string } };
    if (body.error?.message) return `${res.status} ${body.error.message}`;
  } catch {
    // not JSON: return as-is
  }
  return `${res.status} ${text.trim() || res.statusText}`;
}

// ───────────────────────────── agent: tool-call loop ─────────────────────────────

class Agent {
  readonly events = new Emitter<AgentEvent>();
  private history: Message[] = [];
  private controller: AbortController | null = null;
  private readonly tools: Map<string, Tool>;
  private readonly client: ChatClient;
  private readonly config: Config;

  constructor(client: ChatClient, config: Config, tools: Tool[]) {
    this.client = client;
    this.config = config;
    this.tools = new Map(tools.map((t): [string, Tool] => [t.name, t]));
    this.reset();
  }

  reset(): void {
    this.history = [{ role: "system", content: `你是命令行里的编码助手。工作目录：${this.config.cwd}。需要时调用工具。` }];
  }

  get busy(): boolean {
    return this.controller !== null;
  }

  get messageCount(): number {
    return this.history.length;
  }

  abort(): void {
    this.controller?.abort();
  }

  // one question: may take several rounds (model calls tools → send results back), until the model stops calling tools
  async ask(question: string): Promise<string> {
    const controller = new AbortController();
    this.controller = controller;
    const start = this.history.length;
    this.history.push({ role: "user", content: question });
    try {
      for (let turn = 0; turn < this.config.maxTurns; turn++) {
        const tools = [...this.tools.values()];
        const done = await this.client.complete(this.history, tools, controller.signal, (t) =>
          this.events.emit({ type: "text", delta: t }),
        );
        this.history.push(done.message);
        this.events.emit({ type: "turn_end", usage: done.usage });
        const calls = done.message.tool_calls ?? [];
        if (calls.length === 0) return done.message.content ?? "";
        for (const call of calls) {
          const result = await this.runTool(call, controller.signal);
          this.history.push({ role: "tool", tool_call_id: call.id, content: result.output });
        }
      }
      throw new Error(`超过 ${this.config.maxTurns} 轮还没有结束`);
    } catch (e) {
      // failure or abort: drop all messages left by this question, restore history to before the question
      this.history.length = start;
      throw e;
    } finally {
      this.controller = null;
    }
  }

  private async runTool(call: ToolCall, signal: AbortSignal): Promise<ToolResult> {
    this.events.emit({ type: "tool_start", name: call.function.name, args: call.function.arguments });
    let result: ToolResult;
    const tool = this.tools.get(call.function.name);
    if (tool === undefined) {
      result = { output: `没有这个工具：${call.function.name}`, isError: true };
    } else {
      try {
        const parsed: unknown = JSON.parse(call.function.arguments || "{}");
        if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw new ToolError("参数必须是对象");
        for (const key of tool.required) {
          if (!(key in parsed)) throw new ToolError(`缺少参数 ${key}`);
        }
        result = await tool.execute(parsed as ToolArgs, { cwd: this.config.cwd, signal });
      } catch (e) {
        if (signal.aborted) throw e;
        result = { output: `出错：${e instanceof Error ? e.message : String(e)}`, isError: true };
      }
    }
    this.events.emit({ type: "tool_end", name: call.function.name, result });
    return result;
  }
}

// ───────────────────────────── terminal ─────────────────────────────

function parseArgs(argv: string[], env: NodeJS.ProcessEnv): Config {
  const config: Config = {
    baseUrl: env.MINI_BASE_URL ?? "https://api.openai.com/v1",
    model: env.MINI_MODEL ?? "gpt-4o-mini",
    apiKey: env.MINI_API_KEY ?? env.OPENAI_API_KEY ?? "",
    prompt: undefined,
    maxTurns: 8,
    cwd: process.cwd(),
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const value = (): string => {
      const v = argv[++i];
      if (v === undefined) throw new Error(`${a} 后面要跟一个值`);
      return v;
    };
    switch (a) {
      case "-p":
      case "--prompt":
        config.prompt = value();
        break;
      case "--model":
        config.model = value();
        break;
      case "--base-url":
        config.baseUrl = value();
        break;
      case "--max-turns":
        config.maxTurns = Number.parseInt(value(), 10);
        break;
      default:
        throw new Error(`不认识的参数：${a}`);
    }
  }
  if (!Number.isInteger(config.maxTurns) || config.maxTurns < 1) throw new Error("--max-turns 要是正整数");
  return config;
}

function oneLine(s: string, max: number): string {
  const flat = s.replace(/\s+/g, " ").trim();
  return flat.length > max ? flat.slice(0, max - 1) + "…" : flat;
}

// print the agent's events to the terminal
function attachPrinter(agent: Agent, out: (s: string) => void): { atLineStart: () => boolean } {
  let lineStart = true;
  const write = (s: string) => {
    if (s.length === 0) return;
    out(s);
    lineStart = s.endsWith("\n");
  };
  const newline = () => {
    if (!lineStart) write("\n");
  };
  agent.events.subscribe((e) => {
    switch (e.type) {
      case "text":
        write(e.delta);
        break;
      case "tool_start":
        newline();
        write(`⚙ ${e.name} ${oneLine(e.args, 80)}\n`);
        break;
      case "tool_end": {
        const lines = e.result.output.split("\n");
        const head = lines.slice(0, 3).map((l) => "  │ " + l);
        if (lines.length > 3) head.push(`  │ …（共 ${lines.length} 行）`);
        write(`${e.result.isError ? "  ✗" : "  ✓"}\n${head.join("\n")}\n`);
        break;
      }
      case "turn_end":
        if (e.usage.input + e.usage.output > 0) {
          newline();
          write(`[用量 输入 ${e.usage.input} 输出 ${e.usage.output}]\n`);
        }
        break;
    }
  });
  return { atLineStart: () => lineStart };
}

function describeError(e: unknown): string {
  if (e instanceof ApiError) return `接口出错（${e.status}）：${e.message}`;
  if (e instanceof Error) {
    if (e.name === "AbortError") return "已中断";
    const cause = e.cause instanceof Error ? `（${e.cause.message}）` : "";
    return `${e.message}${cause}`;
  }
  return String(e);
}

async function oneShot(agent: Agent, prompt: string, printer: { atLineStart: () => boolean }): Promise<number> {
  try {
    await agent.ask(prompt);
    if (!printer.atLineStart()) process.stdout.write("\n");
    return 0;
  } catch (e) {
    if (!printer.atLineStart()) process.stdout.write("\n");
    console.log(`错误：${describeError(e)}`);
    return e instanceof Error && e.name === "AbortError" ? 130 : 1;
  }
}

// interactive mode: one question per line, read the next line only after the previous question finishes
class LineQueue {
  private lines: string[] = [];
  private waiter: ((line: string | null) => void) | null = null;
  private closed = false;

  push(line: string): void {
    const w = this.waiter;
    if (w !== null) {
      this.waiter = null;
      w(line);
    } else this.lines.push(line);
  }

  close(): void {
    this.closed = true;
    const w = this.waiter;
    if (w !== null) {
      this.waiter = null;
      w(null);
    }
  }

  next(): Promise<string | null> {
    const line = this.lines.shift();
    if (line !== undefined) return Promise.resolve(line);
    if (this.closed) return Promise.resolve(null);
    return new Promise((resolve) => {
      this.waiter = resolve;
    });
  }
}

async function interactive(agent: Agent, printer: { atLineStart: () => boolean }): Promise<number> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: false });
  const queue = new LineQueue();
  rl.on("line", (line: string) => queue.push(line));
  rl.on("close", () => queue.close());
  console.log(`mini-agent（${agent.messageCount} 条系统消息）。/reset 清空历史，/exit 退出。`);
  let failures = 0;
  for (;;) {
    process.stdout.write("> ");
    const line = await queue.next();
    if (line === null) {
      process.stdout.write("\n");
      break;
    }
    const input = line.trim();
    if (input.length === 0) continue;
    if (input === "/exit") break;
    if (input === "/reset") {
      agent.reset();
      console.log("（历史已清空）");
      continue;
    }
    try {
      await agent.ask(input);
      if (!printer.atLineStart()) process.stdout.write("\n");
    } catch (e) {
      failures++;
      if (!printer.atLineStart()) process.stdout.write("\n");
      console.log(`错误：${describeError(e)}`);
    }
    console.log(`（历史 ${agent.messageCount} 条）`);
  }
  rl.close();
  return failures > 0 ? 1 : 0;
}

async function main(): Promise<number> {
  let config: Config;
  try {
    config = parseArgs(process.argv.slice(2), process.env);
  } catch (e) {
    console.log(`错误：${(e as Error).message}`);
    return 2;
  }
  const agent = new Agent(new ChatClient(config), config, TOOLS);
  const printer = attachPrinter(agent, (s) => {
    process.stdout.write(s);
  });
  process.on("SIGINT", () => {
    if (agent.busy) agent.abort();
    else process.exit(130);
  });
  return config.prompt !== undefined ? oneShot(agent, config.prompt, printer) : interactive(agent, printer);
}

main().then((code) => {
  process.exit(code);
});
