// Array.from({ length }, () => null) stored into an array that can hold null (entities' asciiEntities)
type Node2 = string | { value: string | null };
const table: (Node2 | null)[] = Array.from({ length: 5 }, () => null);
table[2] = "two";
table[3] = { value: null };
console.log(JSON.stringify(table), table.length, table[0] === null);
const u: (number | undefined)[] = Array.from({ length: 3 }, () => undefined);
u[1] = 4;
console.log(u.map((x) => x ?? -1).join(","));
