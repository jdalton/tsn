// Split stage module: trims whitespace from both ends of the raw line, and splits out the name, quantity text and unit-price text by the vertical bar.
import type { RawRecord, SplitRecord } from "./types.ts";

export function splitStage(raw: RawRecord): SplitRecord {
  const text = raw.text.trim();
  const parts = text.split("|");
  const name = parts.length > 0 ? parts[0].trim() : "";
  const qtyText = parts.length > 1 ? parts[1].trim() : "";
  const priceText = parts.length > 2 ? parts[2].trim() : "";
  return {
    seq: raw.seq,
    name: name,
    qtyText: qtyText,
    priceText: priceText,
  };
}
