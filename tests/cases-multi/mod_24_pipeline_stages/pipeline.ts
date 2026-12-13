// Pipeline module: chains the three stages in split, parse, score order, and aggregates accepted, rejected and the total amount.
import type {
  ParsedRecord,
  RawRecord,
  ScoredRecord,
  SplitRecord,
} from "./types.ts";
import { splitStage } from "./stage_split.ts";
import { parseStage } from "./stage_parse.ts";
import { scoreStage } from "./stage_score.ts";

export interface StageTrace {
  split: SplitRecord;
  parsed: ParsedRecord;
  scored: ScoredRecord;
}

export interface PipelineResult {
  traces: StageTrace[];
  accepted: ScoredRecord[];
  rejected: number;
  totalAmount: number;
}

export function runPipeline(raws: RawRecord[]): PipelineResult {
  const traces: StageTrace[] = [];
  const accepted: ScoredRecord[] = [];
  let rejected = 0;
  let totalAmount = 0;

  for (const raw of raws) {
    const split = splitStage(raw);
    const parsed = parseStage(split);
    const scored = scoreStage(parsed);
    traces.push({ split: split, parsed: parsed, scored: scored });
    if (scored.grade === "rejected") {
      rejected += 1;
    } else {
      accepted.push(scored);
      totalAmount += scored.amount;
    }
  }

  return {
    traces: traces,
    accepted: accepted,
    rejected: rejected,
    totalAmount: totalAmount,
  };
}
