// Pipeline type module: defines the record structures passed between the split, parse and score stages.
export interface RawRecord {
  seq: number;
  text: string;
}

export interface SplitRecord {
  seq: number;
  name: string;
  qtyText: string;
  priceText: string;
}

export interface ParsedRecord {
  seq: number;
  name: string;
  qty: number;
  price: number;
  ok: boolean;
  problem: string;
}

export interface ScoredRecord {
  seq: number;
  name: string;
  amount: number;
  grade: string;
}
