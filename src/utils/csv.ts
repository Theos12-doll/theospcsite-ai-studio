function escapeCsvCell(value: unknown): string {
  let str = value === null || value === undefined ? '' : String(value);
  // Mitigate spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportToCsv<T extends Record<string, unknown>>(
  filename: string,
  headers: { key: keyof T | string; label: string }[],
  rows: T[]
): void {
  const lines: string[] = [];
  lines.push(headers.map((h) => escapeCsvCell(h.label)).join(','));
  for (const row of rows) {
    lines.push(
      headers
        .map((h) => {
          const val = row[h.key as keyof T];
          if (Array.isArray(val)) return escapeCsvCell(val.join(' | '));
          if (typeof val === 'object' && val !== null && 'toDate' in val) {
            return escapeCsvCell((val as { toDate: () => Date }).toDate().toISOString());
          }
          return escapeCsvCell(val);
        })
        .join(',')
    );
  }
  const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
