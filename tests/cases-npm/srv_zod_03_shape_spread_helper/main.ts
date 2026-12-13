// z.object({ ...agentMigrateAgentShape(), agent: … }). The helper's result reaches the shape position through the spread, so its
// type is a shape too (codegen/zodshape.rs) and the spread copies its schemas into the new shape in order.
import { z } from "zod";

function agentMigrateAgentShape() {
  return {
    type: z.literal("agent:migrate"),
    suggestedComputer: z.string().min(1).optional().describe("The computer you suggest."),
    draftHint: z.string().max(20).optional(),
  };
}
const operationSchema = z.object({ ...agentMigrateAgentShape(), agent: z.string().optional() });
console.log(Object.keys(operationSchema.shape).join(","));
console.log(operationSchema.safeParse({ type: "agent:migrate" }).success, operationSchema.safeParse({ type: "x" }).success);
console.log(JSON.stringify(operationSchema.parse({ type: "agent:migrate", suggestedComputer: "pc", agent: "@a", extra: 1 })));
console.log(operationSchema.safeParse({ type: "agent:migrate", draftHint: "x".repeat(30) }).success);
