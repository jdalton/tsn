// A fake model server (OpenAI-compatible POST /chat/completions, streaming SSE only), used only in tests.
//   node mock-server.mjs [--https]       listen on a random 127.0.0.1 port and print "PORT=<port>" to stdout
// HTTPS uses tests/net-certs/leaf.pem (signed by ca.pem); clients set NODE_EXTRA_CA_CERTS=tests/net-certs/ca.pem.
//
// The scenario is chosen by the "last user message"; the number of tool messages already in the same question decides the round:
//   hello     one-shot Q&A: a few text chunks + usage
//   task      round 1 calls write_file + list_dir (arguments sent in several chunks), round 2 calls bash and read_file, round 3 echoes the received tool results
//   timeout   calls bash to run sleep, timing out after 0.3 s; then the final answer
//   slow      sends a few text chunks then stops (waiting for the client to abort)
//   error     500 + a JSON error; ratelimit 429 + plain text
//   cut       sends two text chunks then disconnects
//   other     echoes the question and history length (used by interactive mode)
// Returns 401 when the key isn't "test-key".
import http from "node:http";
import https from "node:https";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const certs = path.join(here, "../../tests/net-certs");
const useHttps = process.argv.includes("--https");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function chunk(delta, finish = null) {
  return { id: "chatcmpl-mock", object: "chat.completion.chunk", model: "mock", choices: [{ index: 0, delta, finish_reason: finish }] };
}

async function stream(res, events, { hang = false, cut = false } = {}) {
  res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" });
  for (const e of events) {
    if (res.destroyed) return;
    res.write(`data: ${JSON.stringify(e)}\n\n`);
    await sleep(5);
  }
  if (cut) {
    await sleep(20);
    res.socket.destroy();
    return;
  }
  if (hang) {
    // send nothing more: wait for the client to disconnect
    await new Promise((r) => res.on("close", r));
    return;
  }
  res.write("data: [DONE]\n\n");
  res.end();
}

function textEvents(text, pieces, usage) {
  const out = [chunk({ role: "assistant", content: "" })];
  const n = Math.max(1, Math.ceil([...text].length / pieces));
  const chars = [...text];
  for (let i = 0; i < chars.length; i += n) out.push(chunk({ content: chars.slice(i, i + n).join("") }));
  out.push(chunk({}, "stop"));
  if (usage) out.push({ id: "chatcmpl-mock", object: "chat.completion.chunk", choices: [], usage });
  return out;
}

// tool calls: send arguments piece by piece (simulate the real API breaking the JSON apart)
function toolEvents(calls, text = "") {
  const out = [chunk({ role: "assistant", content: text.length > 0 ? text : null })];
  calls.forEach((c, index) => {
    out.push(chunk({ tool_calls: [{ index, id: `call_${c.name}_${index}`, type: "function", function: { name: c.name, arguments: "" } }] }));
    const args = JSON.stringify(c.args);
    for (let i = 0; i < args.length; i += 7) out.push(chunk({ tool_calls: [{ index, function: { arguments: args.slice(i, i + 7) } }] }));
  });
  out.push(chunk({}, "tool_calls"));
  out.push({ id: "chatcmpl-mock", object: "chat.completion.chunk", choices: [], usage: { prompt_tokens: 50, completion_tokens: 20 } });
  return out;
}

async function handle(req, res) {
  if (req.method !== "POST" || req.url !== "/v1/chat/completions") {
    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: { message: `no route ${req.method} ${req.url}` } }));
    return;
  }
  let raw = "";
  for await (const part of req) raw += part;
  const body = JSON.parse(raw);
  if (req.headers.authorization !== "Bearer test-key") {
    res.writeHead(401, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: { message: "Incorrect API key provided", type: "invalid_request_error" } }));
    return;
  }
  const msgs = body.messages;
  let lastUser = -1;
  msgs.forEach((m, i) => {
    if (m.role === "user") lastUser = i;
  });
  const question = msgs[lastUser].content;
  const toolMsgs = msgs.slice(lastUser + 1).filter((m) => m.role === "tool");
  const usage = { prompt_tokens: JSON.stringify(msgs).length, completion_tokens: 7 };

  switch (question) {
    case "hello":
      return stream(res, textEvents(`你好！我是 ${body.model}，收到 ${body.tools.length} 个工具：${body.tools.map((t) => t.function.name).join("、")}。`, 6, usage));
    case "task":
      if (toolMsgs.length === 0) {
        return stream(res, toolEvents([
          { name: "write_file", args: { path: "notes/todo.txt", content: "一、写代码\n二、跑测试\n三、提交 ✓\n" } },
          { name: "list_dir", args: { path: "notes" } },
        ], "先建一个文件。"));
      }
      if (toolMsgs.length === 2) {
        return stream(res, toolEvents([
          { name: "bash", args: { command: "wc -l < notes/todo.txt; echo 错误输出 >&2; ls no-such-file" } },
          { name: "read_file", args: { path: "notes/todo.txt" } },
        ]));
      }
      return stream(res, textEvents(`收到 ${toolMsgs.length} 个工具结果：\n` + toolMsgs.map((m) => `- ${m.tool_call_id}: ${JSON.stringify(m.content)}`).join("\n") + "\n完成。", 5, usage));
    case "timeout":
      if (toolMsgs.length === 0) return stream(res, toolEvents([{ name: "bash", args: { command: "echo start; sleep 5; echo never", timeout: 0.3 } }, { name: "nope", args: {} }, { name: "read_file", args: {} }]));
      return stream(res, textEvents("结果：" + toolMsgs.map((m) => JSON.stringify(m.content)).join(" | "), 3, null));
    case "slow":
      return stream(res, textEvents("我要说很长的一段话，", 3, null).slice(0, 4), { hang: true });
    case "cut":
      return stream(res, textEvents("说到一半就", 2, null).slice(0, 3), { cut: true });
    case "error":
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: { message: "The server had an error while processing your request.", type: "server_error" } }));
      return;
    case "ratelimit":
      res.writeHead(429, { "Content-Type": "text/plain" });
      res.end("Too Many Requests\n");
      return;
    default: {
      const users = msgs.filter((m) => m.role === "user").map((m) => m.content);
      return stream(res, textEvents(`第 ${users.length} 个问题「${question}」，历史 ${msgs.length} 条，之前问过：${users.slice(0, -1).join("/") || "无"}`, 4, usage));
    }
  }
}

const wrap = (req, res) => handle(req, res).catch((e) => { try { res.destroy(e); } catch {} });
const server = useHttps
  ? https.createServer({ key: fs.readFileSync(path.join(certs, "leaf.key")), cert: fs.readFileSync(path.join(certs, "leaf.pem")) }, wrap)
  : http.createServer(wrap);
server.listen(0, "127.0.0.1", () => {
  console.log(`PORT=${server.address().port}`);
});
