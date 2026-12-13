// Test super.method(): a report base class generates the header and body, and an audit subclass reuses them and appends a footer.
class Report {
  title: string;
  rows: number[];

  constructor(title: string, rows: number[]) {
    this.title = title;
    this.rows = rows;
  }
  header(): string {
    return "== " + this.title + " ==";
  }
  body(): string {
    let parts = "";
    for (let i = 0; i < this.rows.length; i++) {
      if (i > 0) parts += ",";
      parts += this.rows[i];
    }
    return "rows[" + parts + "]";
  }
  total(): number {
    let sum = 0;
    for (const v of this.rows) sum += v;
    return sum;
  }
  render(): string {
    return this.header() + " | " + this.body() + " | total=" + this.total();
  }
}

class AuditedReport extends Report {
  auditor: string;
  checksum: number;

  constructor(title: string, rows: number[], auditor: string) {
    super(title, rows);
    this.auditor = auditor;
    this.checksum = 0;
  }
  header(): string {
    return super.header() + " [audited]";
  }
  body(): string {
    this.checksum = super.total() % 97;
    return super.body() + " crc=" + this.checksum;
  }
  render(): string {
    return super.render() + " | by=" + this.auditor;
  }
}

class QuietReport extends Report {
  limit: number;

  constructor(title: string, rows: number[], limit: number) {
    super(title, rows);
    this.limit = limit;
  }
  body(): string {
    if (this.rows.length > this.limit) return "truncated " + this.limit + "/" + this.rows.length;
    return super.body();
  }
}

const reports: Report[] = [];
for (let i = 0; i < 8; i++) {
  const rows: number[] = [];
  for (let j = 0; j <= i; j++) rows.push((i + 1) * 11 + j * 3);
  if (i % 2 === 0) reports.push(new AuditedReport("daily" + i, rows, "aud" + i));
  else reports.push(new QuietReport("daily" + i, rows, 3));
}
let sum = 0;
let audited = 0;
for (const r of reports) {
  console.log(r.render());
  sum += r.total();
  if (r instanceof AuditedReport) audited += r.checksum;
}
console.log("sum", sum, "auditedChecksum", audited, "count", reports.length);
