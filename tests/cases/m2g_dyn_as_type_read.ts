// (value as { type?: unknown }).type on dynamic values whose keys are not those of the asserted type
type Resp = { type: "ui_response"; id: string; value: string } | { type: "ui_response"; id: string; cancelled: true };

function handle(line: string): void {
	const parsed: unknown = JSON.parse(line);
	if (typeof parsed === "object" && parsed !== null && "type" in parsed && (parsed as Resp).type === "ui_response") {
		const r = parsed as Resp;
		console.log(JSON.stringify(r));
	}
}

function kindOf(value: unknown): unknown {
	return (value as { type?: unknown }).type;
}

const models: unknown[] = JSON.parse('[{"id":"m1","type":"chat","name":"A"},{"id":"m2","type":"embed"},{"name":"B"}]');
console.log(models.filter((m) => (m as { type?: unknown }).type === "chat").length);
for (const m of models) console.log(String(kindOf(m)));
handle('{"type":"ui_response","id":"1","value":"v"}');
handle('{"type":"ui_response","id":"2","cancelled":true}');
handle('{"type":"other"}');
