import data from "./data.json" with { type: "json" };

console.log(data.name, data.version, data.enabled, data.tags.join(","));
const ids: string[] = [];
for (const m of Object.values(data.models)) {
	ids.push(`${m.id}:${m.type}:${m.cost.input + m.cost.output}`);
}
console.log(ids.join(" "));
console.log(data.models["chat:large"].limit);
console.log(JSON.stringify(data.models["chat:small"]));
