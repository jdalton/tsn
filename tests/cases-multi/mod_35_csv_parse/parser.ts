// CSV parsing module: splits text lines into a header and a records array, returns the table type defined by this module, and supports simple double-quoted fields.
export interface CsvRow {
  cells: string[];
}

export interface CsvTable {
  header: string[];
  rows: CsvRow[];
}

export function parseLine(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;
  let i = 0;
  while (i < line.length) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      fields.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
    i += 1;
  }
  fields.push(current.trim());
  return fields;
}

export function parseTable(lines: string[]): CsvTable {
  const header: string[] = [];
  const rows: CsvRow[] = [];
  for (const line of lines) {
    if (line.trim().length === 0) continue;
    const cells = parseLine(line);
    if (header.length === 0) {
      for (const cell of cells) header.push(cell);
    } else {
      rows.push({ cells });
    }
  }
  return { header, rows };
}

export function columnIndex(table: CsvTable, name: string): number {
  for (let i = 0; i < table.header.length; i++) {
    if (table.header[i] === name) return i;
  }
  return -1;
}

export function cellAt(row: CsvRow, index: number): string {
  if (index < 0 || index >= row.cells.length) return "";
  return row.cells[index];
}

export function widthOf(table: CsvTable): number {
  let width = table.header.length;
  for (const row of table.rows) {
    if (row.cells.length > width) width = row.cells.length;
  }
  return width;
}
