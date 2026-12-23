// [Armanio] Raporu Excel'in açabildiği CSV dosyası olarak indirir.
// Türkçe Excel ayırıcı olarak noktalı virgül, kuruş için virgül bekler (1800,5); BOM (\uFEFF) Türkçe karakterleri korur.
export function toCsv(rows) {
  const cell = (value) => {
    // = + - @ ile başlayan metni (ör. bir eğitmen adı) Excel formül sanmasın diye başına ' konur.
    const text = typeof value === 'number' ? String(value).replace('.', ',') : String(value ?? '').replace(/^[=+\-@\t\r]/, "'$&");
    return /[";\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  return '\uFEFF' + rows.map((row) => row.map(cell).join(';')).join('\r\n');
}

export function downloadFile(fileName, content, type = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = Object.assign(document.createElement('a'), { href: url, download: fileName });
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
