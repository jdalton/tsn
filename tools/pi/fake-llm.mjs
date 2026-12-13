// A scripted fake model server for pi's end-to-end tests (tools/pi/v2-e2e.sh). One server speaks four wire protocols,
// chosen by the request path:
//   .../chat/completions          openai-completions (SSE `data:` chunks, `[DONE]`)
//   .../responses                 openai-responses   (SSE `event:` + `data:` typed events)
//   .../messages                  anthropic-messages (SSE message_start … message_stop)
//   ...:streamGenerateContent     google-generative-ai (SSE `data:` GenerateContentResponse chunks)
// GET .../models lists one model. Every request is appended to $FAKE_LOG (one JSON line: method, url, body).
// $FAKE_SCRIPT is a JSON array; its n-th entry answers the n-th model request (after the array: the default text reply):
//   {"text": "…"}                         a streamed text reply (pieces of $FAKE_PIECE characters, default 6)
//   {"tool": {"name", "arguments"}}       one tool call;  {"tools": [ {...}, {...} ]}  several in one reply
//   {"status": 429, "message": "…"}       an HTTP error with a JSON body (retry-after: 0)
//   {"cut": n}                            the default text reply's stream cut (socket destroyed) after n events
//   {"hang": true}                        headers sent, then nothing until the client goes away
//   {"long": {"pieces": n, "size": k}}    a long text reply: n pieces of k characters (deterministic text)
//   "repeat:<n>:<json>"                   (as an array element) the entry <json> n times
//   $FAKE_DELAY_MS: pause between streamed events (default 0).
//   node tools/pi/fake-llm.mjs <port>
import http from "node:http";
import fs from "node:fs";

const port = Number(process.argv[2] ?? 18433);
const log = process.env.FAKE_LOG;
const piece = Number(process.env.FAKE_PIECE ?? 6);
const delay = Number(process.env.FAKE_DELAY_MS ?? 0);
const script = [];
for (const s of JSON.parse(process.env.FAKE_SCRIPT ?? "[]")) {
	if (typeof s === "string" && s.startsWith("repeat:")) {
		const m = /^repeat:(\d+):(.*)$/s.exec(s);
		for (let i = 0; i < Number(m[1]); i++) script.push(JSON.parse(m[2]));
	} else script.push(s);
}
const DEFAULT = { text: "Hello from the fake server." };
let turn = 0;

const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu"];
function longText(n, k) {
	const out = [];
	let w = 0;
	for (let i = 0; i < n; i++) {
		let s = "";
		while (s.length < k) {
			s += (w % 17 === 16 ? "\n\n" : w % 9 === 8 ? ".\n" : " ") + words[(w * 7) % words.length];
			w++;
		}
		out.push(s.slice(0, k));
	}
	return out;
}
function pieces(text) {
	const out = [];
	for (let i = 0; i < text.length; i += piece) out.push(text.slice(i, i + piece));
	return out.length ? out : [""];
}
function toolsOf(step) {
	return step.tools ?? (step.tool ? [step.tool] : null);
}

// Each protocol: a list of SSE frames (strings) for a text reply or tool calls.
const usage = { in: 10, out: 5 };
const P = {
	completions(step) {
		const base = { id: "chatcmpl-fake", object: "chat.completion.chunk", created: 1700000000, model: "fake-1" };
		const f = (o) => `data: ${JSON.stringify({ ...base, ...o })}\n\n`;
		const out = [];
		const tools = toolsOf(step);
		if (tools) {
			tools.forEach((t, i) => {
				const args = JSON.stringify(t.arguments);
				out.push(f({ choices: [{ index: 0, delta: { ...(i === 0 ? { role: "assistant", content: null } : {}), tool_calls: [{ index: i, id: `call_fake_${turn}_${i}`, type: "function", function: { name: t.name, arguments: "" } }] }, finish_reason: null }] }));
				for (let j = 0; j < args.length; j += 7) out.push(f({ choices: [{ index: 0, delta: { tool_calls: [{ index: i, function: { arguments: args.slice(j, j + 7) } }] }, finish_reason: null }] }));
			});
			out.push(f({ choices: [{ index: 0, delta: {}, finish_reason: "tool_calls" }] }));
		} else {
			out.push(f({ choices: [{ index: 0, delta: { role: "assistant", content: "" }, finish_reason: null }] }));
			for (const t of step.parts) out.push(f({ choices: [{ index: 0, delta: { content: t }, finish_reason: null }] }));
			out.push(f({ choices: [{ index: 0, delta: {}, finish_reason: "stop" }] }));
		}
		out.push(f({ choices: [], usage: { prompt_tokens: usage.in, completion_tokens: usage.out, total_tokens: usage.in + usage.out } }));
		out.push("data: [DONE]\n\n");
		return out;
	},
	responses(step) {
		let seq = 0;
		const f = (type, o) => `event: ${type}\ndata: ${JSON.stringify({ type, sequence_number: seq++, ...o })}\n\n`;
		const resp = { id: "resp_fake", object: "response", created_at: 1700000000, model: "fake-1", status: "in_progress", output: [] };
		const out = [f("response.created", { response: resp }), f("response.in_progress", { response: resp })];
		const items = [];
		const tools = toolsOf(step);
		if (tools) {
			tools.forEach((t, i) => {
				const args = JSON.stringify(t.arguments);
				const item = { type: "function_call", id: `fc_fake_${turn}_${i}`, call_id: `call_fake_${turn}_${i}`, name: t.name, arguments: "", status: "in_progress" };
				out.push(f("response.output_item.added", { output_index: i, item }));
				for (let j = 0; j < args.length; j += 7) out.push(f("response.function_call_arguments.delta", { item_id: item.id, output_index: i, delta: args.slice(j, j + 7) }));
				out.push(f("response.function_call_arguments.done", { item_id: item.id, output_index: i, arguments: args }));
				const done = { ...item, arguments: args, status: "completed" };
				out.push(f("response.output_item.done", { output_index: i, item: done }));
				items.push(done);
			});
		} else {
			const id = `msg_fake_${turn}`;
			const text = step.parts.join("");
			out.push(f("response.output_item.added", { output_index: 0, item: { type: "message", id, status: "in_progress", role: "assistant", content: [] } }));
			out.push(f("response.content_part.added", { item_id: id, output_index: 0, content_index: 0, part: { type: "output_text", text: "", annotations: [] } }));
			for (const t of step.parts) out.push(f("response.output_text.delta", { item_id: id, output_index: 0, content_index: 0, delta: t }));
			out.push(f("response.output_text.done", { item_id: id, output_index: 0, content_index: 0, text }));
			const part = { type: "output_text", text, annotations: [] };
			out.push(f("response.content_part.done", { item_id: id, output_index: 0, content_index: 0, part }));
			const item = { type: "message", id, status: "completed", role: "assistant", content: [part] };
			out.push(f("response.output_item.done", { output_index: 0, item }));
			items.push(item);
		}
		out.push(f("response.completed", { response: { ...resp, status: "completed", output: items, usage: { input_tokens: usage.in, input_tokens_details: { cached_tokens: 0 }, output_tokens: usage.out, output_tokens_details: { reasoning_tokens: 0 }, total_tokens: usage.in + usage.out } } }));
		return out;
	},
	anthropic(step) {
		const f = (type, o) => `event: ${type}\ndata: ${JSON.stringify({ type, ...o })}\n\n`;
		const out = [f("message_start", { message: { id: `msg_fake_${turn}`, type: "message", role: "assistant", model: "fake-1", content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: usage.in, output_tokens: 1 } } })];
		const tools = toolsOf(step);
		if (tools) {
			tools.forEach((t, i) => {
				const args = JSON.stringify(t.arguments);
				out.push(f("content_block_start", { index: i, content_block: { type: "tool_use", id: `toolu_fake_${turn}_${i}`, name: t.name, input: {} } }));
				for (let j = 0; j < args.length; j += 7) out.push(f("content_block_delta", { index: i, delta: { type: "input_json_delta", partial_json: args.slice(j, j + 7) } }));
				out.push(f("content_block_stop", { index: i }));
			});
		} else {
			out.push(f("content_block_start", { index: 0, content_block: { type: "text", text: "" } }));
			for (const t of step.parts) out.push(f("content_block_delta", { index: 0, delta: { type: "text_delta", text: t } }));
			out.push(f("content_block_stop", { index: 0 }));
		}
		out.push(f("message_delta", { delta: { stop_reason: tools ? "tool_use" : "end_turn", stop_sequence: null }, usage: { output_tokens: usage.out } }));
		out.push(f("message_stop", {}));
		return out;
	},
	google(step) {
		const f = (o) => `data: ${JSON.stringify(o)}\r\n\r\n`;
		const um = { promptTokenCount: usage.in, candidatesTokenCount: usage.out, totalTokenCount: usage.in + usage.out };
		const tools = toolsOf(step);
		if (tools) return [f({ candidates: [{ content: { role: "model", parts: tools.map((t) => ({ functionCall: { name: t.name, args: t.arguments } })) }, finishReason: "STOP", index: 0 }], usageMetadata: um, modelVersion: "fake-1" })];
		const out = step.parts.map((t) => f({ candidates: [{ content: { role: "model", parts: [{ text: t }] }, index: 0 }], modelVersion: "fake-1" }));
		out.push(f({ candidates: [{ content: { role: "model", parts: [{ text: "" }] }, finishReason: "STOP", index: 0 }], usageMetadata: um, modelVersion: "fake-1" }));
		return out;
	},
};

function protocolOf(url) {
	const path = url.split("?")[0];
	if (path.endsWith("/chat/completions")) return "completions";
	if (path.endsWith("/responses")) return "responses";
	if (path.endsWith("/messages")) return "anthropic";
	if (/:(stream)?generateContent$/i.test(path)) return "google";
	return null;
}

const server = http.createServer((req, res) => {
	let body = "";
	req.on("data", (c) => (body += c));
	req.on("end", async () => {
		let parsed = null;
		try {
			parsed = body ? JSON.parse(body) : null;
		} catch {
			parsed = body;
		}
		if (log) fs.appendFileSync(log, JSON.stringify({ method: req.method, url: req.url, body: parsed }) + "\n");
		if (req.method === "GET" && /\/models$/.test(req.url)) {
			res.writeHead(200, { "content-type": "application/json" });
			res.end(JSON.stringify({ object: "list", data: [{ id: "fake-1", object: "model", owned_by: "fake" }] }));
			return;
		}
		const proto = req.method === "POST" ? protocolOf(req.url) : null;
		if (!proto) {
			res.writeHead(404, { "content-type": "application/json" });
			res.end(JSON.stringify({ error: { message: `fake: no route for ${req.method} ${req.url}` } }));
			return;
		}
		const step = { ...(script[turn] ?? DEFAULT) };
		turn++;
		if (step.status) {
			res.writeHead(step.status, { "content-type": "application/json", "retry-after": "0", "retry-after-ms": "0" });
			res.end(JSON.stringify({ type: "error", error: { type: "fake_error", code: step.status, message: step.message ?? `fake status ${step.status}` } }));
			return;
		}
		res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache", connection: "keep-alive" });
		if (step.hang) {
			res.flushHeaders();
			return; // the client's timeout or abort closes the connection
		}
		if (step.long) step.parts = longText(step.long.pieces, step.long.size);
		else if (!toolsOf(step)) step.parts = pieces(step.text ?? DEFAULT.text);
		const frames = P[proto](step);
		const n = step.cut ?? frames.length;
		for (let i = 0; i < n && i < frames.length; i++) {
			if (!res.write(frames[i])) await new Promise((r) => res.once("drain", r));
			if (delay) await new Promise((r) => setTimeout(r, delay));
		}
		if (step.cut !== undefined) res.destroy();
		else res.end();
	});
});
server.listen(port, "127.0.0.1", () => console.log(`fake llm on ${port}`));
