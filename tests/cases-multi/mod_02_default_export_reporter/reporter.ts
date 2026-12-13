// Reconciliation report module: default-exports a Reporter class that lays out fixed-width columns, handling the header, details and totals.
export default class Reporter {
  title: string;
  width: number;

  constructor(title: string, width: number) {
    this.title = title;
    this.width = width;
  }

  pad(text: string, width: number): string {
    let out = text;
    while (out.length < width) out += " ";
    return out;
  }

  format(cents: number): string {
    const negative = cents < 0;
    const abs = negative ? -cents : cents;
    const yuan = Math.floor(abs / 100);
    const fen = abs % 100;
    const fenText = fen < 10 ? "0" + fen : "" + fen;
    return (negative ? "-" : "") + yuan + "." + fenText;
  }

  divider(): string {
    let out = "";
    for (let i = 0; i < this.width; i++) out += "-";
    return out;
  }

  heading(): string[] {
    const rows: string[] = [];
    rows.push(this.title);
    rows.push(this.pad("项目", 16) + this.pad("方向", 6) + "金额");
    rows.push(this.divider());
    return rows;
  }

  row(label: string, direction: string, cents: number): string {
    return this.pad(label, 16) + this.pad(direction, 6) + this.format(cents);
  }

  subtotal(label: string, cents: number): string {
    return this.pad(label, 22) + this.format(cents);
  }

  note(text: string): string {
    return "[" + text + "]";
  }
}
