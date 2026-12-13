// A destructured parameter with a default whose declared type is already optional (the contextual `(options?: O) => …`):
// `({ label = "none" } = {}) => …` (pi's openai-codex-responses.ts release callbacks).
type O = { label?: string; n?: number };
const h: (options?: O) => string = ({ label = "none", n = 1 } = {}) => `${label}x${n}`;
console.log(h(), h({ label: "a" }), h({ n: 3 }), h(undefined), h({}));
const lst: ((o?: O) => string)[] = [({ label } = {}) => "L" + label, ({ n = 0 } = { n: 9 }) => "N" + n];
for (const f of lst) console.log(f(), f({ label: "q", n: 2 }));
function call(cb: (o?: { keep?: boolean }) => void): void { cb(); cb({ keep: true }); cb({ keep: false }); }
call(({ keep = true } = {}) => console.log("keep", keep));
