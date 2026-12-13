// An A[] with more fields assigned to a B[] with fewer: both sides share the same array (previously it silently read at the wrong offsets, later it was explicitly rejected).
// Now the two element types share one struct (representation merge, see codegen/pi2.rs), the array is handed out as-is, and modifications are visible on both sides
interface Full { level: number; id: number; name: string }
interface Slim { id: number; name: string }
const full: Full[] = [{ level: 17, id: 1, name: "x" }];
const slim: Slim[] = full;
for (const s of slim) console.log(s.id, s.name);
slim.push({ id: 2, name: "y" });
full[0].name = "z";
console.log(full.length, full[1].id, slim[0].name, full[1].level);
