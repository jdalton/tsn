// A struct only decoded from JSON and output again: its optional fields count as "possibly assigned later" only when this
// type's own fields are assigned somewhere (by symbol), not when another type has same-named fields that are (pi's bug report
// reads diagnostics entries { ..., rawStopReason?, errorMessage? } while AssistantMessage.rawStopReason is assigned elsewhere).
interface Entry { entryId: string; stopReason: string; rawStopReason?: string; errorMessage?: string; }
interface Msg { role: string; stopReason: string; errorMessage?: string; rawStopReason?: string; }
const m: Msg = { role: "assistant", stopReason: "stop" };
if (m.role.length > 3) m.errorMessage = "bad";
m.rawStopReason = "length";
console.log(m.role, m.errorMessage, m.rawStopReason);
const es = JSON.parse('[{"entryId":"a","stopReason":"stop"},{"entryId":"b","stopReason":"error","rawStopReason":"x","errorMessage":"y"}]') as Entry[];
for (const e of es) console.log(JSON.stringify(e));
console.log(JSON.stringify(es, null, 1));
