// A fake OpenAI-compatible server for pi's print mode (tools/pi/print-run.sh): POST /v1/chat/completions answers with a fixed
// streamed reply (SSE chunks + usage), GET /v1/models lists one model. Each request body is appended to $FAKE_LOG (one JSON per line).
// FAKE_TOOL='{"name":"bash","arguments":{"command":"echo hi"}}': a request whose last message is not a tool result is answered
// with that tool call (streamed in pieces, finish_reason "tool_calls"); the request after the tool result gets the fixed
// reply (tools/pi/v2-print.sh).
//   node tools/pi/fake-openai.mjs <port>
import http from "node:http";
import fs from "node:fs";

const port = Number(process.argv[2] ?? 18431);
const log = process.env.FAKE_LOG;
const reply = ["Hello", " from", " the fake", " server."];
const tool = process.env.FAKE_TOOL ? JSON.parse(process.env.FAKE_TOOL) : null;

const server = http.createServer((req, res) => {
	let body = "";
	req.on("data", (c) => (body += c));
	req.on("end", () => {
		if (log) fs.appendFileSync(log, JSON.stringify({ method: req.method, url: req.url, body: body ? JSON.parse(body) : null }) + "\n");
		if (req.method === "GET" && req.url === "/v1/models") {
			res.writeHead(200, { "content-type": "application/json" });
			res.end(JSON.stringify({ object: "list", data: [{ id: "fake-1", object: "model", owned_by: "fake" }] }));
			return;
		}
		if (req.method !== "POST" || req.url !== "/v1/chat/completions") {
			res.writeHead(404, { "content-type": "application/json" });
			res.end(JSON.stringify({ error: { message: "not found" } }));
			return;
		}
		const base = { id: "chatcmpl-fake", object: "chat.completion.chunk", created: 1700000000, model: "fake-1" };
		const req_ = body ? JSON.parse(body) : {};
		if (!req_.stream) {
			res.writeHead(200, { "content-type": "application/json" });
			res.end(JSON.stringify({ id: "chatcmpl-fake", object: "chat.completion", created: 1700000000, model: "fake-1",
				choices: [{ index: 0, message: { role: "assistant", content: reply.join("") }, finish_reason: "stop" }],
				usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 } }));
			return;
		}
		res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache", connection: "keep-alive" });
		const send = (o) => res.write(`data: ${JSON.stringify(o)}\n\n`);
		const msgs = req_.messages ?? [];
		if (tool && msgs.length && msgs[msgs.length - 1].role !== "tool") {
			const args = JSON.stringify(tool.arguments);
			send({ ...base, choices: [{ index: 0, delta: { role: "assistant", content: null, tool_calls: [{ index: 0, id: "call_fake_1", type: "function", function: { name: tool.name, arguments: "" } }] }, finish_reason: null }] });
			for (let i = 0; i < args.length; i += 7) send({ ...base, choices: [{ index: 0, delta: { tool_calls: [{ index: 0, function: { arguments: args.slice(i, i + 7) } }] }, finish_reason: null }] });
			send({ ...base, choices: [{ index: 0, delta: {}, finish_reason: "tool_calls" }] });
			send({ ...base, choices: [], usage: { prompt_tokens: 12, completion_tokens: 7, total_tokens: 19 } });
			res.end("data: [DONE]\n\n");
			return;
		}
		send({ ...base, choices: [{ index: 0, delta: { role: "assistant", content: "" }, finish_reason: null }] });
		for (const t of reply) send({ ...base, choices: [{ index: 0, delta: { content: t }, finish_reason: null }] });
		send({ ...base, choices: [{ index: 0, delta: {}, finish_reason: "stop" }] });
		send({ ...base, choices: [], usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 } });
		res.end("data: [DONE]\n\n");
	});
});
server.listen(port, "127.0.0.1", () => console.log(`fake openai on ${port}`));
