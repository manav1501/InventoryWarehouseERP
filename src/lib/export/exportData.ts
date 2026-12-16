import * as XLSX from 'xlsx'
import { jsPDF } from 'jspdf'

export function exportTable(filename: string, rows: Record<string, string | number>[], kind: 'csv' | 'xlsx') {
  const sheet = XLSX.utils.json_to_sheet(rows)
  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, sheet, 'STOCKFLOW')
  XLSX.writeFile(book, `${filename}.${kind}`, { bookType: kind })
}

export function exportPdf(title: string, subtitle: string, headers: string[], rows: string[][]) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' })
  const colW = Math.min(140, (760 - 40) / Math.max(headers.length, 1))
  const pageRows = 28
  const pages = Math.max(1, Math.ceil(rows.length / pageRows))

  for (let page = 0; page < pages; page += 1) {
    if (page > 0) doc.addPage()
    doc.setFont('times', 'bold')
    doc.setFontSize(16)
    doc.setTextColor(20)
    doc.text(title, 40, 42)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(90)
    doc.text(`${subtitle} · page ${page + 1}/${pages}`, 40, 58)
    doc.setTextColor(20)
    let y = 84
    doc.setFont('helvetica', 'bold')
    headers.forEach((h, i) => doc.text(String(h).slice(0, 22), 40 + i * colW, y))
    doc.setFont('helvetica', 'normal')
    rows.slice(page * pageRows, page * pageRows + pageRows).forEach((row) => {
      y += 16
      row.forEach((cell, i) => doc.text(String(cell).slice(0, 22), 40 + i * colW, y))
    })
    doc.setFontSize(8)
    doc.setTextColor(120)
    doc.text('STOCKFLOW ERP · data extract', 40, 560)
  }
  doc.save(`${title.replace(/\s+/g, '-').toLowerCase()}.pdf`)
}
