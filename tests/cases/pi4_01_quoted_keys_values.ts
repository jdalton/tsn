// Object.values on an object with quoted keys (stored as a dictionary, values are dynamic values): elements must be taken out of the dynamic value and then have their fields read
const models = {
	"chat:small": { id: "small", cost: { input: 0.5, output: 1.5 }, limit: null },
	"chat:large": { id: "large", cost: { input: 3, output: 15 }, limit: 200000 },
};
const ids: string[] = [];
for (const m of Object.values(models)) {
	ids.push(`${m.id}:${m.cost.input + m.cost.output}`);
}
console.log(ids.join(" "));
console.log(models["chat:large"].limit, models["chat:small"].limit);
// What comes out is the very object in the dictionary (not a copy): modifying it is visible when reading from the dictionary
const first = Object.values(models)[0];
first.id = "tiny";
console.log(models["chat:small"].id, JSON.stringify(models));
