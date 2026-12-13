void import("./side.ts").catch((err: unknown) => {
	console.log("failed", err instanceof Error ? err.message : String(err));
});

async function again(): Promise<void> {
	const a = await import("./side.ts");
	const b = await import("./side.ts");
	console.log("same", a === b);
}
again().then(() => console.log("done"));
