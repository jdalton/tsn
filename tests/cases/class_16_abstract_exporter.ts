// Test an abstract class implementing an interface: an exporter base class implements the interface, and subclasses only provide payload assembly.
interface Exporter {
  format(): string;
  size(): number;
}

abstract class BaseExporter implements Exporter {
  table: string;
  rows: string[];

  constructor(table: string, rows: string[]) {
    this.table = table;
    this.rows = rows;
  }

  abstract payload(): string;

  format(): string {
    return this.table + "|" + this.payload();
  }

  size(): number {
    let n = 0;
    for (const r of this.rows) n += r.length;
    return n;
  }
}

class CsvExporter extends BaseExporter {
  delimiter: string;

  constructor(table: string, rows: string[], delimiter: string) {
    super(table, rows);
    this.delimiter = delimiter;
  }

  payload(): string {
    return this.rows.join(this.delimiter);
  }
}

class JsonExporter extends BaseExporter {
  quote: boolean;

  constructor(table: string, rows: string[], quote: boolean) {
    super(table, rows);
    this.quote = quote;
  }

  payload(): string {
    let out = "[";
    for (let i = 0; i < this.rows.length; i++) {
      if (i > 0) out += ",";
      out += this.quote ? "\"" + this.rows[i] + "\"" : this.rows[i];
    }
    return out + "]";
  }
}

const exporters: BaseExporter[] = [
  new CsvExporter("users", ["ann", "bob", "cid", "dee"], ";"),
  new JsonExporter("orders", ["1001", "1002", "1003"], true),
  new CsvExporter("metrics", [], ","),
];
let bytes = 0;
for (const ex of exporters) {
  console.log(ex.format(), "size", ex.size());
  bytes += ex.size();
}
console.log("exporters", exporters.length, "bytes", bytes, "implements", exporters[0] instanceof BaseExporter);
