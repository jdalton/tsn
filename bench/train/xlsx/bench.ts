// xlsx (SheetJS): build workbooks from generated tables, write to xlsx / csv / html / json formats in memory, read them back, address cells and ranges, sheet_to_json / json_to_sheet, formats.
import * as XLSX from "xlsx";
let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
let h = 1, acc = 0, same = 0;
for (let i = 0; i < 40; i++) {
  const rows: any[][] = [["id", "name", "price", "when", "ok", "note"]];
  for (let r = 0, n = 20 + rnd(60); r < n; r++) rows.push([r, "item" + rnd(1000), rnd(100000) / 100, new Date(Date.UTC(2020, rnd(12), 1 + rnd(28))), rnd(2) == 0, rnd(5) == 0 ? "a,b\"c" : "plain"]);
  const ws = XLSX.utils.aoa_to_sheet(rows, { cellDates: true }); ws["!cols"] = [{ wch: 8 }, { wch: 20 }];
  ws["G1"] = { t: "s", v: "total" }; ws["G2"] = { t: "n", f: "SUM(C2:C" + rows.length + ")", v: 0 }; ws["!ref"] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: rows.length - 1, c: 6 } });
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Data"); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows.slice(1).map(r => ({ a: r[0], b: r[1] }))), "Json");
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer; acc += buf.length;
  const back = XLSX.read(buf, { type: "buffer", cellDates: true }); const j = XLSX.utils.sheet_to_json(back.Sheets["Data"], { header: 1 }) as any[][]; acc += j.length;
  const csv = XLSX.utils.sheet_to_csv(ws); const csv2 = XLSX.utils.sheet_to_csv(back.Sheets["Data"]); if (csv === csv2) same++; h = hash(h, csv); h = hash(h, XLSX.utils.sheet_to_html(ws).length + "" + JSON.stringify(XLSX.utils.sheet_to_json(back.Sheets["Json"]).slice(0, 5)));
  const fromCsv = XLSX.read(csv, { type: "string" }); acc += XLSX.utils.decode_range(fromCsv.Sheets[fromCsv.SheetNames[0]]["!ref"]!).e.r;
}
console.log("acc", acc, "same", same, "hash", h, XLSX.utils.encode_cell({ r: 5, c: 28 }), XLSX.version);
