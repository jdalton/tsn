// Score stage module: computes the amount for valid records and assigns A/B/C tiers, while invalid records are uniformly classified as rejected.
import type { ParsedRecord, ScoredRecord } from "./types.ts";

export function scoreStage(parsed: ParsedRecord): ScoredRecord {
  if (!parsed.ok) {
    return {
      seq: parsed.seq,
      name: parsed.name,
      amount: 0,
      grade: "rejected",
    };
  }
  const amount = parsed.qty * parsed.price;
  let grade = "C";
  if (amount >= 500) {
    grade = "A";
  } else if (amount >= 200) {
    grade = "B";
  }
  return {
    seq: parsed.seq,
    name: parsed.name,
    amount: amount,
    grade: grade,
  };
}
