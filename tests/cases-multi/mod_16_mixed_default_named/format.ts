// Report formatting module: default-exports a full-line formatting function, and also named-exports helper functions for currency, amount and proportion.
console.log("[format] 顶层副作用：格式化器已就绪");

export const CURRENCY = "CNY";

export function money(cents: number): string {
  const negative = cents < 0;
  const abs = negative ? -cents : cents;
  const yuan = Math.floor(abs / 100);
  const rest = abs % 100;
  const fraction = rest < 10 ? "0" + rest : "" + rest;
  return (negative ? "-" : "") + CURRENCY + " " + yuan + "." + fraction;
}

export function percent(part: number, whole: number): string {
  const tenths = whole === 0 ? 0 : Math.round((part * 1000) / whole);
  return Math.floor(tenths / 10) + "." + (tenths % 10) + "%";
}

export default function formatRow(index: number, label: string, cents: number): string {
  const no = index < 10 ? "0" + index : "" + index;
  return no + " | " + label + " | " + money(cents);
}
