// expect-error: has no such field, and whether the object originally carried it
// pi's openai-completions.ts `(choice.delta as { reasoning_details?: unknown }).reasoning_details`: the delta's struct has no such
// field, but the object it stands for may have carried it (JSON.parse drops unknown keys into the struct; Node prints the array).
// Generated a field access on the struct before (gcc: has no member named f_reasoning_details); now refused explicitly.
interface Delta {
  content?: string | null;
  role?: "assistant";
}
interface Chunk {
  choices: { delta: Delta; index: number }[];
}
const c = JSON.parse('{"choices":[{"delta":{"content":"b","reasoning_details":[{"t":1}]},"index":0}]}') as Chunk;
const choice = c.choices[0];
const rd = (choice.delta as { reasoning_details?: unknown }).reasoning_details;
console.log(choice.delta.content, JSON.stringify(rd));
