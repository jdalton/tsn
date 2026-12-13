// Statistics module: default-exports a range summary function, and also named-exports two helper functions for median and range.
console.log("[stats] 顶层副作用：统计器已就绪");

export interface Stats {
  count: number;
  total: number;
  mean: number;
  min: number;
  max: number;
}

export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = values.slice().sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid];
  return Math.floor((sorted[mid - 1] + sorted[mid]) / 2);
}

export function spread(values: number[]): number {
  if (values.length === 0) return 0;
  let min = values[0];
  let max = values[0];
  for (const value of values) {
    if (value < min) min = value;
    if (value > max) max = value;
  }
  return max - min;
}

export default function summarize(values: number[]): Stats {
  if (values.length === 0) {
    return { count: 0, total: 0, mean: 0, min: 0, max: 0 };
  }
  let total = 0;
  let min = values[0];
  let max = values[0];
  for (const value of values) {
    total += value;
    if (value < min) min = value;
    if (value > max) max = value;
  }
  return {
    count: values.length,
    total,
    mean: Math.floor(total / values.length),
    min,
    max,
  };
}
