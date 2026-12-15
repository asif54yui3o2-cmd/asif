import React, { useEffect, useState } from 'react';
import { Download, Printer, X } from 'lucide-react';
import { HotelSettings, Invoice, InvoiceItem, Payment } from '../../types/hotel';
import { downloadA4InvoicePdf, downloadThermalReceiptPdf } from '../../lib/pdfGenerator';
import { A4InvoiceDocument } from './A4InvoiceDocument';
import { ThermalReceiptDocument } from './ThermalReceiptDocument';
import { useToast } from '../../context/ToastContext';

interface PrintModalProps {
  invoice: Invoice;
  items: InvoiceItem[];
  payments: Payment[];
  settings: HotelSettings;
  initialFormat?: 'a4' | 'thermal';
  focusedPayment?: Payment | null;
  onClose: () => void;
}

export const PrintModal: React.FC<PrintModalProps> = ({
  invoice,
  items,
  payments,
  settings,
  initialFormat,
  focusedPayment = null,
  onClose,
}) => {
  const { showToast } = useToast();
  const [formatMode, setFormatMode] = useState<'a4' | 'thermal'>(
    initialFormat || settings.defaultPrintFormat || 'a4'
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-print-format', formatMode);
    return () => {
      document.documentElement.removeAttribute('data-print-format');
    };
  }, [formatMode]);

  const activePayment = focusedPayment || payments[0] || null;

  const handlePrint = () => {
    document.documentElement.setAttribute('data-print-format', formatMode);
    showToast(
      'Print Dialog Ready',
      `Prepared ${formatMode === 'a4' ? 'A4 Hotel Invoice' : '80mm Thermal Receipt'} for printing.`,
      'info'
    );
    setTimeout(() => {
      window.print();
    }, 60);
  };

  const handleDownloadPdf = () => {
    if (formatMode === 'a4') {
      downloadA4InvoicePdf(invoice, items, payments, settings);
      showToast('PDF Downloaded', `${invoice.invoiceNumber}.pdf saved.`);
    } else {
      downloadThermalReceiptPdf(invoice, items, activePayment, settings);
      showToast('Receipt PDF Downloaded', `80mm thermal receipt PDF saved.`);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex flex-col overflow-y-auto print:static print:bg-white print:p-0 print:block"
      role="dialog"
      aria-modal="true"
      aria-label="Invoice and Receipt Print Preview"
    >
      {/* Toolbar hidden during print */}
      <div
        data-no-print="true"
        className="no-print sticky top-0 z-10 bg-[#101B2D] text-white border-b border-white/15 px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-white/10 rounded-lg p-1">
            <button
              type="button"
              onClick={() => setFormatMode('a4')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                formatMode === 'a4'
                  ? 'bg-[#C6A66B] text-[#101B2D]'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              A4 Hotel Invoice
            </button>
            <button
              type="button"
              onClick={() => setFormatMode('thermal')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                formatMode === 'thermal'
                  ? 'bg-[#C6A66B] text-[#101B2D]'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              80mm Thermal Receipt
            </button>
          </div>
          <span className="hidden md:inline text-xs text-white/70 font-mono-tabular">
            {invoice.invoiceNumber} · {invoice.bookingRef}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-white/25 text-xs font-medium hover:bg-white/10 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download PDF</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C6A66B] text-[#101B2D] text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{formatMode === 'a4' ? 'Print A4 Invoice' : 'Print 80mm Receipt'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close print preview"
            className="p-2 rounded-lg hover:bg-white/10 text-white/80 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Document Viewport */}
      <div className="print-only-container flex-1 py-8 px-4 print:p-0">
        {formatMode === 'a4' ? (
          <A4InvoiceDocument
            invoice={invoice}
            items={items}
            payments={payments}
            settings={settings}
          />
        ) : (
          <ThermalReceiptDocument
            invoice={invoice}
            items={items}
            payment={activePayment}
            settings={settings}
          />
        )}
      </div>
    </div>
  );
};
