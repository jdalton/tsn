// docs/REPORT-dcopy.md: a typed dictionary declared from an any property is a view: set, delete and growth reach the original.
const box: any = JSON.parse('{"m": {"a": 1, "z": 0}}');
const m: Record<string, number> = box.m;
m.x = 1;
m["y"] = 2;
m.a += 10;
delete m.z;
console.log(JSON.stringify(box), Object.keys(m).join(","), m.a);
