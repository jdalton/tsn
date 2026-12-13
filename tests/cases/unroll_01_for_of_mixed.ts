type MembersData = { readonly state: ReadonlyMap<string, number>; readonly methods: ReadonlyMap<string, string[]>; readonly events: ReadonlyMap<string, boolean> };
const md: MembersData = { state: new Map([["a", 1], ["b", 2]]), methods: new Map([["m", ["x"]]]), events: new Map([["e", true], ["a", false]]) };
function recordGiven(given: ReadonlyMap<string, boolean>, { state, methods, events }: MembersData, grantable: ReadonlySet<string>): ReadonlyMap<string, boolean> {
  const recorded = new Map(given);
  for (const members of [state, methods, events]) {
    for (const member of members.keys()) {
      const now = grantable.has(member);
      const was = recorded.get(member);
      if (was === undefined) recorded.set(member, now);
      else if (was !== now) throw new Error(`"${member}" changed`);
    }
    console.log("size", members.size, recorded.size);
  }
  return recorded;
}
const r = recordGiven(new Map([["b", false]]), md, new Set(["a", "m"]));
console.log([...r].map(([k, v]) => `${k}=${v}`).join(","));
try {
  recordGiven(new Map([["b", true]]), md, new Set(["a"]));
} catch (e) {
  console.log((e as Error).message);
}
let order = "";
const pick = (s: string, n: number): string | number => {
  order += s;
  return s === "n" ? n : s;
};
for (const x of [pick("s", 1), [1, 2], pick("n", 7)]) console.log(typeof x === "object" ? x.length : x);
console.log(order);
