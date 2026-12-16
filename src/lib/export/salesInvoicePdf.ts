import { jsPDF } from 'jspdf'
import type { DomainData, Invoice, SalesOrder } from '@/types'

function inr(n: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(n || 0)
}

/** Frontend-only GST tax invoice PDF for a sales order / linked invoice. */
export function downloadSalesInvoicePdf(data: DomainData, so: SalesOrder, invoice?: Invoice | null) {
  const customer = data.customers.find((c) => c.id === so.customerId)
  const company = data.company
  const inv = invoice ?? data.invoices.find((i) => i.referenceType === 'SO' && i.referenceId === so.id)
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' })
  const left = 40
  let y = 48

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.text(company.legalName, left, y)
  y += 16
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(80)
  doc.text(`${company.address1}, ${company.city} ${company.pin}`, left, y)
  y += 12
  doc.text(`GSTIN ${company.gstin}`, left, y)
  y += 24

  doc.setTextColor(20)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(14)
  doc.text('TAX INVOICE', left, y)
  y += 18
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.text(`Invoice: ${inv?.number ?? 'DRAFT'}`, left, y)
  doc.text(`Order: ${so.number}`, 320, y)
  y += 14
  doc.text(`Date: ${(inv?.issuedOn ?? so.orderDate).slice(0, 10)}`, left, y)
  doc.text(`Status: ${inv?.status ?? so.status}`, 320, y)
  y += 22

  doc.setFont('helvetica', 'bold')
  doc.text('Bill to', left, y)
  y += 14
  doc.setFont('helvetica', 'normal')
  doc.text(customer?.name ?? 'Customer', left, y)
  y += 12
  doc.text(`${customer?.address1 ?? ''} ${customer?.address2 ?? ''}`.trim(), left, y)
  y += 12
  doc.text(`${customer?.city ?? ''} ${customer?.pin ?? ''} · GSTIN ${customer?.gstin ?? '—'}`, left, y)
  y += 22

  doc.setFont('helvetica', 'bold')
  doc.text('SKU', left, y)
  doc.text('Qty', 220, y)
  doc.text('Rate', 280, y)
  doc.text('Tax', 360, y)
  doc.text('Amount', 440, y)
  y += 10
  doc.setDrawColor(200)
  doc.line(left, y, 555, y)
  y += 14
  doc.setFont('helvetica', 'normal')

  so.lines.forEach((line) => {
    const product = data.products.find((p) => p.id === line.productId)
    const tax = round2(line.cgst + line.sgst + line.igst)
    doc.text((product?.sku ?? line.productId).slice(0, 24), left, y)
    doc.text(String(line.qty), 220, y)
    doc.text(inr(line.unitPrice), 280, y)
    doc.text(inr(tax), 360, y)
    doc.text(inr(line.lineTotal), 440, y)
    y += 14
    if (y > 720) {
      doc.addPage()
      y = 48
    }
  })

  y += 12
  doc.line(left, y, 555, y)
  y += 18
  doc.text(`Taxable: ${inr(so.subtotal)}`, 360, y)
  y += 14
  doc.text(`Tax: ${inr(so.taxTotal)}`, 360, y)
  y += 14
  doc.setFont('helvetica', 'bold')
  doc.text(`Grand total: ${inr(inv?.total ?? so.grandTotal)}`, 360, y)
  y += 28
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(120)
  doc.text('STOCKFLOW ERP · tax invoice', left, y)
  doc.save(`${(inv?.number ?? so.number).replace(/\s+/g, '-')}.pdf`)
}

function round2(n: number) {
  return Math.round(n * 100) / 100
}
