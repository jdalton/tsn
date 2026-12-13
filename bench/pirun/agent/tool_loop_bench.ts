// pirun-env: TSN_NO_TYPECHECK=1
// Timing workload (release bar, pi/daemon load; tools/remote-pirun.sh --time): tests/pirun/agent/tool_loop.ts's agent run repeated
// ROUNDS times (argv[2], default 1); prints counts and a checksum of the event lines and final messages only.
// The original: pi-agent's tool loop (agentLoop) driven by a fake model: a scripted stream function that streams text deltas and tool calls,
// two tools (one fails, one has invalid arguments), and a final answer. Prints the event sequence and the resulting messages
// (timestamps left out). The tools are declared in the erased form (AgentTool<any>): a typed AgentTool<typeof schema> put into
// context.tools would need its execute adapted to take the arguments as a dynamic value decoded into a fixed struct, which tsn
// does not support yet (docs/REPORT-tuirun.md).
import {
	type AssistantMessage,
	createAssistantMessageEventStream,
	type Message,
	type Model,
	type UserMessage,
} from "@earendil-works/pi-ai";
import { num, obj, str } from "@earendil-works/pi-schema";
import { agentLoop } from "../../src/agent-loop.ts";
import type { AgentContext, AgentEvent, AgentMessage, AgentTool, AgentToolResult } from "../../src/types.ts";

const usage = () => ({
	input: 3,
	output: 5,
	cacheRead: 0,
	cacheWrite: 0,
	totalTokens: 8,
	cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 },
});

const model: Model<"openai-responses"> = {
	id: "mock",
	name: "mock",
	api: "openai-responses",
	provider: "openai",
	baseUrl: "https://example.invalid",
	reasoning: false,
	input: ["text"],
	cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
	contextWindow: 8192,
	maxTokens: 2048,
};

function assistant(content: AssistantMessage["content"], stopReason: AssistantMessage["stopReason"]): AssistantMessage {
	return { role: "assistant", content, api: "openai-responses", provider: "openai", model: "mock", usage: usage(), stopReason, timestamp: 0 };
}

const addSchema = obj({ a: num({ description: "first" }), b: num({ description: "second" }) });
const addTool: AgentTool<any> = {
	name: "add",
	label: "Add",
	description: "Add two numbers",
	parameters: addSchema,
	execute: async (_id: string, args: any): Promise<AgentToolResult<any>> => ({ content: [{ type: "text", text: `${args.a} + ${args.b} = ${args.a + args.b}` }], details: { sum: args.a + args.b } }),
};
const echoSchema = obj({ text: str() });
const failTool: AgentTool<any> = {
	name: "fail",
	label: "Fail",
	description: "Always fails",
	parameters: echoSchema,
	execute: async (_id: string, args: any): Promise<AgentToolResult<any>> => {
		throw new Error(`cannot handle ${args.text}`);
	},
};

let call = 0; // turn counter of the current run (reset per run)
const seen: string[] = [];
function streamFn(_m: unknown, ctx: { messages: Message[] }) {
	seen.push(ctx.messages.map((m) => m.role).join(","));
	const s = createAssistantMessageEventStream();
	const turn = call++;
	queueMicrotask(() => {
		if (turn === 0) {
			const partial = assistant([], "toolUse");
			s.push({ type: "start", partial });
			const text = "Let me compute.";
			partial.content.push({ type: "text", text: "" });
			s.push({ type: "text_start", contentIndex: 0, partial });
			for (const piece of ["Let ", "me ", "compute."]) {
				(partial.content[0] as { text: string }).text += piece;
				s.push({ type: "text_delta", contentIndex: 0, delta: piece, partial });
			}
			s.push({ type: "text_end", contentIndex: 0, content: text, partial });
			const msg = assistant(
				[
					{ type: "text", text },
					{ type: "toolCall", id: "c1", name: "add", arguments: { a: 2, b: 40 } },
					{ type: "toolCall", id: "c2", name: "fail", arguments: { text: "this" } },
					{ type: "toolCall", id: "c3", name: "add", arguments: { a: "x" } },
					{ type: "toolCall", id: "c4", name: "missing", arguments: {} },
				],
				"toolUse",
			);
			s.push({ type: "done", reason: "toolUse", message: msg });
		} else {
			s.push({ type: "done", reason: "stop", message: assistant([{ type: "text", text: `Done after ${turn} tool round.` }], "stop") });
		}
	});
	return s;
}

function show(e: AgentEvent): string {
	switch (e.type) {
		case "message_start":
		case "message_end":
			return `${e.type} ${e.message.role}`;
		case "message_update":
			return `${e.type} ${e.assistantMessageEvent.type}${"delta" in e.assistantMessageEvent ? ` ${JSON.stringify(e.assistantMessageEvent.delta)}` : ""}`;
		case "tool_execution_start":
			return `${e.type} ${e.toolCallId} ${e.toolName} ${JSON.stringify(e.args)}`;
		case "tool_execution_end":
			return `${e.type} ${e.toolCallId} ${e.toolName} error=${e.isError}`;
		case "turn_end":
			return `${e.type} results=${e.toolResults.length}`;
		case "agent_end":
			return `${e.type} messages=${e.messages.length}`;
		default:
			return e.type;
	}
}

function text(m: AgentMessage): string {
	if (m.role === "user") return typeof m.content === "string" ? m.content : `[${m.content.length} blocks]`;
	if (m.role === "assistant" || m.role === "toolResult")
		return m.content.map((c) => (c.type === "text" ? c.text : c.type === "toolCall" ? `[call ${c.name}]` : `[${c.type}]`)).join(" ");
	return m.role;
}

async function once(): Promise<[number, number, number]> {
	call = 0;
	seen.length = 0;
	const context: AgentContext = { messages: [], tools: [addTool, failTool] };
	const user: UserMessage = { role: "user", content: "add 2 and 40", timestamp: 0 };
	const stream = agentLoop(
		[user],
		context,
		{ model, convertToLlm: (ms: AgentMessage[]) => ms.filter((m) => m.role === "user" || m.role === "assistant" || m.role === "toolResult") as Message[] },
		undefined,
		streamFn,
	);
	let events = 0, sum = 0;
	for await (const e of stream) { events++; sum += show(e).length; }
	const messages = await stream.result();
	for (const m of messages) sum += text(m).length + (m.role === "toolResult" ? JSON.stringify(m.details).length : 0);
	return [events, messages.length, sum + seen.join(" | ").length];
}

async function main(): Promise<void> {
	const ROUNDS = Number(process.argv[2] || "1");
	let events = 0, messages = 0, sum = 0;
	for (let r = 0; r < ROUNDS; r++) {
		const [e, m, s] = await once();
		events += e; messages += m; sum += s;
	}
	console.log("rounds", ROUNDS, "events", events, "messages", messages, "checksum", sum);
}

main().catch((e) => {
	console.log("error", e instanceof Error ? e.message : String(e));
});
