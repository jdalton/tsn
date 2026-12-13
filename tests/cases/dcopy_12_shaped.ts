// docs/REPORT-dcopy.md: a view whose dynamic value holds a typed container (boxed with its shape, put there by typed code): writes land in it.
function mk(): number[] { return [1, 2, 5]; }
function rec(): Record<string, number> { const r: Record<string, number> = {}; r.a = 1; return r; }
const holder: any = { xs: mk(), m: rec(), list: [{ n: 1 }] };
const xs = holder.xs as number[];
xs.push(3);
xs[0] = 10;
xs.splice(1, 1);
const m: Record<string, number> = holder.m;
m.b = 2;
m["c"] = 3;
m.a++;
const list = holder.list as { n: number }[];
list[0].n += 5;
list.push({ n: 9 });
console.log(JSON.stringify(holder), xs.length, xs.indexOf(5), Object.keys(m).join(","));
