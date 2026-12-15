import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';
import {
  HotelSettings,
  Invoice,
  InvoiceItem,
  Payment,
  RestaurantOrder,
} from '../types/hotel';
import { formatUsd } from './bookingEngine';

export function downloadA4InvoicePdf(
  invoice: Invoice,
  items: InvoiceItem[],
  payments: Payment[],
  settings: HotelSettings
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header band
  doc.setFillColor(16, 27, 45);
  doc.rect(0, 0, pageWidth, 34, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('times', 'bold');
  doc.setFontSize(22);
  doc.text(settings.hotelName, 14, 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(198, 166, 107);
  doc.text('HOTEL & RESORT · COASTAL CALIFORNIA', 14, 21);

  doc.setTextColor(225, 228, 232);
  doc.setFontSize(8);
  doc.text(settings.address, 14, 27);
  doc.text(`${settings.phone}  ·  ${settings.email}  ·  ${settings.website}`, 14, 31.5);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('INVOICE', pageWidth - 14, 17, { align: 'right' });
  doc.setFontSize(9);
  doc.setTextColor(198, 166, 107);
  doc.text(invoice.invoiceNumber, pageWidth - 14, 24, { align: 'right' });
  doc.setTextColor(225, 228, 232);
  doc.setFont('helvetica', 'normal');
  doc.text(`Status: ${invoice.paymentStatus.toUpperCase()}`, pageWidth - 14, 29.5, { align: 'right' });

  // Meta & Guest Grid
  let y = 44;
  doc.setTextColor(16, 27, 45);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('GUEST INFORMATION', 14, y);
  doc.text('RESERVATION & INVOICE DETAILS', 110, y);

  doc.setDrawColor(210, 214, 220);
  doc.line(14, y + 2, 102, y + 2);
  doc.line(110, y + 2, pageWidth - 14, y + 2);

  y += 8;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(invoice.guestName, 14, y);
  doc.text(invoice.guestEmail, 14, y + 5);
  doc.text(invoice.guestPhone, 14, y + 10);
  if (invoice.guestAddress) {
    const addrLines = doc.splitTextToSize(invoice.guestAddress, 85);
    doc.text(addrLines, 14, y + 15);
  }

  doc.text(`Booking Reference: ${invoice.bookingRef}`, 110, y);
  doc.text(`Invoice Date: ${format(new Date(invoice.createdAt), 'MMM dd, yyyy')}`, 110, y + 5);
  doc.text(`Check-In: ${invoice.checkIn}   Check-Out: ${invoice.checkOut}`, 110, y + 10);
  doc.text(`Payment Due: ${invoice.dueDate}`, 110, y + 15);
  doc.text(
    `Room ${invoice.roomNumber} · ${invoice.roomCategory} (${invoice.nights} nights, ${invoice.guestsCount} guests)`,
    110,
    y + 20
  );

  // Itemized Charges Table
  const tableRows = items.map((item) => [
    item.description,
    item.category.replace('_', ' ').toUpperCase(),
    String(item.quantity),
    formatUsd(item.unitPrice),
    formatUsd(item.total),
  ]);

  if (tableRows.length === 0) {
    tableRows.push([
      `${invoice.roomCategory} — Room ${invoice.roomNumber}`,
      'ROOM',
      String(invoice.nights),
      formatUsd(invoice.subtotal / Math.max(1, invoice.nights)),
      formatUsd(invoice.subtotal),
    ]);
  }

  autoTable(doc, {
    startY: 82,
    head: [['Description', 'Category', 'Qty', 'Unit Price', 'Total (USD)']],
    body: tableRows,
    theme: 'grid',
    headStyles: { fillColor: [16, 27, 45], textColor: [255, 255, 255], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [23, 26, 33] },
    columnStyles: {
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
    },
  });

  const afterTableY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 120;
  let summaryY = afterTableY + 10;

  const summaryLines: [string, string][] = [
    ['Room & Service Subtotal', formatUsd(invoice.subtotal + invoice.additionalCharges)],
  ];
  if (invoice.discountAmount > 0) {
    summaryLines.push(['Promotional Discount', `-${formatUsd(invoice.discountAmount)}`]);
  }
  const taxable = Math.max(0, invoice.subtotal + invoice.additionalCharges - invoice.discountAmount);
  summaryLines.push(['Taxable Amount', formatUsd(taxable)]);
  summaryLines.push([`Occupancy Tax (${invoice.taxRate}%)`, formatUsd(invoice.taxAmount)]);
  summaryLines.push(['Resort Amenity Fee', formatUsd(invoice.resortFee)]);
  summaryLines.push(['Grand Total (USD)', formatUsd(invoice.grandTotal)]);
  summaryLines.push(['Amount Paid', formatUsd(invoice.amountPaid)]);
  summaryLines.push(['Outstanding Balance', formatUsd(invoice.balanceDue)]);

  const rightColX = pageWidth - 14;
  const labelColX = pageWidth - 95;

  summaryLines.forEach(([label, value], idx) => {
    const isTotal = label === 'Grand Total (USD)' || label === 'Outstanding Balance';
    doc.setFont('helvetica', isTotal ? 'bold' : 'normal');
    doc.setFontSize(isTotal ? 10 : 9);
    doc.text(label, labelColX, summaryY);
    doc.text(value, rightColX, summaryY, { align: 'right' });
    if (idx === 4) {
      doc.setDrawColor(198, 166, 107);
      doc.line(labelColX, summaryY + 2, rightColX, summaryY + 2);
      summaryY += 2;
    }
    summaryY += 5.8;
  });

  // Payment history block
  if (payments.length > 0) {
    const payStartY = Math.max(summaryY + 6, afterTableY + 10);
    if (payStartY < 245) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.text('PAYMENT TRANSACTIONS', 14, payStartY);
      autoTable(doc, {
        startY: payStartY + 3,
        head: [['Receipt #', 'Date', 'Method', 'Reference', 'Type', 'Amount']],
        body: payments.map((p) => [
          p.receiptNumber,
          format(new Date(p.createdAt), 'MMM dd, yyyy'),
          p.method.replace('_', ' ').toUpperCase(),
          p.transactionRef,
          p.type.toUpperCase(),
          formatUsd(p.amount),
        ]),
        theme: 'plain',
        headStyles: { fillColor: [244, 241, 234], textColor: [16, 27, 45], fontSize: 8 },
        bodyStyles: { fontSize: 8 },
      });
    }
  }

  // Footer
  const pageHeight = doc.internal.pageSize.getHeight();
  doc.setDrawColor(210, 214, 220);
  doc.line(14, pageHeight - 36, pageWidth - 14, pageHeight - 36);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(90, 96, 106);
  const policyLines = doc.splitTextToSize(`Cancellation Policy: ${settings.cancellationPolicy}`, pageWidth - 28);
  doc.text(policyLines, 14, pageHeight - 31);
  doc.text('Authorized Signature: ___________________________', 14, pageHeight - 14);
  doc.setFont('times', 'italic');
  doc.setFontSize(10);
  doc.setTextColor(16, 27, 45);
  doc.text(`Thank you for choosing ${settings.hotelName}.`, pageWidth - 14, pageHeight - 14, { align: 'right' });

  if (invoice.isDemo) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(139, 144, 153);
    doc.text('Portfolio Demonstration Invoice — No real monetary charge occurred.', 14, pageHeight - 7);
  }

  doc.save(`${invoice.invoiceNumber}.pdf`);
}

export function downloadThermalReceiptPdf(
  invoice: Invoice,
  items: InvoiceItem[],
  payment: Payment | null,
  settings: HotelSettings
) {
  const height = Math.max(165, 125 + items.length * 8);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [80, height] });
  const w = 80;
  let y = 8;

  doc.setFont('courier', 'bold');
  doc.setFontSize(12);
  doc.text(settings.hotelName, w / 2, y, { align: 'center' });
  y += 4.5;
  doc.setFont('courier', 'normal');
  doc.setFontSize(7.2);
  doc.text('HOTEL & RESORT · BIG SUR, CA', w / 2, y, { align: 'center' });
  y += 3.8;
  doc.text(settings.phone, w / 2, y, { align: 'center' });
  y += 3.8;
  doc.text(settings.email, w / 2, y, { align: 'center' });
  y += 4;
  doc.text('------------------------------------------', w / 2, y, { align: 'center' });
  y += 4.5;

  doc.setFontSize(7.5);
  const receiptId = payment?.receiptNumber || invoice.invoiceNumber;
  doc.text(`Receipt : ${receiptId}`, 5, y);
  y += 4;
  doc.text(`Booking : ${invoice.bookingRef}`, 5, y);
  y += 4;
  doc.text(`Guest   : ${invoice.guestName}`, 5, y);
  y += 4;
  doc.text(`Room    : ${invoice.roomNumber} (${invoice.nights} nights)`, 5, y);
  y += 4;
  doc.text(`Stay    : ${invoice.checkIn} -> ${invoice.checkOut}`, 5, y);
  y += 4;
  doc.text(`Date    : ${format(new Date(), 'yyyy-MM-dd HH:mm')}`, 5, y);
  y += 4;
  doc.text('------------------------------------------', w / 2, y, { align: 'center' });
  y += 4.5;

  const lines = items.length > 0
    ? items
    : [
        {
          description: `Room ${invoice.roomNumber} (${invoice.nights}n)`,
          total: invoice.subtotal,
        },
      ];

  lines.forEach((line) => {
    const label = line.description.slice(0, 24);
    doc.text(label, 5, y);
    doc.text(formatUsd(line.total), 75, y, { align: 'right' });
    y += 4.2;
  });

  doc.text('------------------------------------------', w / 2, y, { align: 'center' });
  y += 4.5;

  const rows: [string, string][] = [
    ['Subtotal', formatUsd(invoice.subtotal + invoice.additionalCharges)],
    ['Discount', `-${formatUsd(invoice.discountAmount)}`],
    [`Tax (${invoice.taxRate}%)`, formatUsd(invoice.taxAmount)],
    ['Resort Fee', formatUsd(invoice.resortFee)],
    ['TOTAL', formatUsd(invoice.grandTotal)],
    ['Paid', formatUsd(payment ? payment.amount : invoice.amountPaid)],
    ['Balance Due', formatUsd(invoice.balanceDue)],
  ];

  rows.forEach(([k, v]) => {
    doc.setFont('courier', k === 'TOTAL' ? 'bold' : 'normal');
    doc.text(k, 5, y);
    doc.text(v, 75, y, { align: 'right' });
    y += 4.2;
  });

  doc.setFont('courier', 'normal');
  doc.text('------------------------------------------', w / 2, y, { align: 'center' });
  y += 4.5;
  doc.text(`Method: ${(payment?.method || 'FOLIO').toUpperCase()}`, 5, y);
  y += 4;
  doc.text(`Status: ${invoice.paymentStatus.toUpperCase()}`, 5, y);
  y += 6;
  doc.text(`Thank you for choosing ${settings.hotelName}`, w / 2, y, { align: 'center' });
  if (invoice.isDemo || payment?.isDemo) {
    y += 4;
    doc.text('DEMO RECEIPT - SIMULATED TRANSACTION', w / 2, y, { align: 'center' });
  }

  doc.save(`${receiptId}-80mm.pdf`);
}

export function downloadRestaurantOrderReceiptPdf(order: RestaurantOrder, settings: HotelSettings) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [80, 140] });
  const w = 80;
  let y = 8;

  doc.setFont('courier', 'bold');
  doc.setFontSize(11);
  doc.text('OCEANIS AT THE GRANDHAVEN', w / 2, y, { align: 'center' });
  y += 4.5;
  doc.setFont('courier', 'normal');
  doc.setFontSize(7.5);
  doc.text(settings.phone, w / 2, y, { align: 'center' });
  y += 4;
  doc.text('------------------------------------------', w / 2, y, { align: 'center' });
  y += 4.5;
  doc.text(`Order   : ${order.orderNumber}`, 5, y);
  y += 4;
  doc.text(`Guest   : ${order.guestName}`, 5, y);
  y += 4;
  doc.text(`Service : ${order.orderType.replace('_', ' ').toUpperCase()}`, 5, y);
  y += 4;
  doc.text(`Detail  : ${order.tableOrTime}`, 5, y);
  y += 4.5;
  doc.text('------------------------------------------', w / 2, y, { align: 'center' });
  y += 4.5;

  (order.items || []).forEach((item) => {
    doc.text(`${item.quantity}x ${item.name.slice(0, 21)}`, 5, y);
    doc.text(formatUsd(item.total), 75, y, { align: 'right' });
    y += 4.2;
  });

  doc.text('------------------------------------------', w / 2, y, { align: 'center' });
  y += 4.5;
  doc.setFont('courier', 'bold');
  doc.text('TOTAL', 5, y);
  doc.text(formatUsd(order.totalAmount), 75, y, { align: 'right' });
  y += 6;
  doc.setFont('courier', 'normal');
  doc.text('Thank you for dining with us.', w / 2, y, { align: 'center' });
  doc.save(`${order.orderNumber}-receipt.pdf`);
}

export function exportCsvReport(filename: string, headers: string[], rows: (string | number)[][]) {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
