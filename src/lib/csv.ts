type Cell = string | number;

/** Text that starts with = + - @ would run as a formula in Excel, so it is prefixed with an apostrophe. */
const cell = (v: Cell) => {
  const t = typeof v === "string" && /^[=+\-@]/.test(v) ? `'${v}` : String(v);
  return `"${t.replace(/"/g, '""')}"`;
};

/** UTF-8 with BOM so Excel and Google Sheets open it cleanly. */
export const toCsv = (rows: Cell[][]) => "\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n");

export function downloadCsv(name: string, csv: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
