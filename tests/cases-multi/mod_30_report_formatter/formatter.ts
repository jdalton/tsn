// Formatting module: provides plain-text layout functions such as left, right and center alignment, integer thousands separators, percentages and separator lines.
export type Align = "left" | "right" | "center";

export function pad(text: string, width: number, align: Align): string {
  if (text.length >= width) return text;
  const space = width - text.length;
  if (align === "right") {
    return " ".repeat(space) + text;
  }
  if (align === "center") {
    const left = Math.floor(space / 2);
    const right = space - left;
    return " ".repeat(left) + text + " ".repeat(right);
  }
  return text + " ".repeat(space);
}

export function center(text: string, width: number): string {
  return pad(text, width, "center");
}

export function row(cells: string[], widths: number[], aligns: Align[]): string {
  const parts: string[] = [];
  for (let i = 0; i < cells.length; i++) {
    const width = i < widths.length ? widths[i] : cells[i].length;
    const align: Align = i < aligns.length ? aligns[i] : "left";
    parts.push(pad(cells[i], width, align));
  }
  return parts.join(" | ");
}

export function divider(width: number, ch: string): string {
  return ch.repeat(width);
}

export function formatAmount(value: number): string {
  const text = String(value);
  let out = "";
  let count = 0;
  for (let i = text.length - 1; i >= 0; i--) {
    out = text.charAt(i) + out;
    count += 1;
    if (count % 3 === 0 && i > 0) {
      out = "," + out;
    }
  }
  return out;
}

export function formatBp(bp: number): string {
  const whole = Math.floor(bp / 100);
  const tenth = Math.floor((bp % 100) / 10);
  return whole + "." + tenth + "%";
}
