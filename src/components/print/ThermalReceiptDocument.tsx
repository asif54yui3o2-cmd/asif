import React from 'react';
import { format } from 'date-fns';
import { HotelSettings, Invoice, InvoiceItem, Payment } from '../../types/hotel';
import { formatUsd } from '../../lib/bookingEngine';

interface ThermalReceiptDocumentProps {
  invoice: Invoice;
  items: InvoiceItem[];
  payment?: Payment | null;
  settings: HotelSettings;
}

export const ThermalReceiptDocument: React.FC<ThermalReceiptDocumentProps> = ({
  invoice,
  items,
  payment,
  settings,
}) => {
  const receiptNo = payment?.receiptNumber || invoice.invoiceNumber;
  const lines =
    items.length > 0
      ? items
      : [
          {
            id: 'room-fallback',
            description: `Room ${invoice.roomNumber} (${invoice.nights} nights)`,
            quantity: invoice.nights,
            total: invoice.subtotal,
          },
        ];

  return (
    <div className="print-document-thermal bg-white text-black font-mono text-[11px] leading-[1.4] w-[80mm] max-w-[80mm] mx-auto p-4 border border-slate-300 shadow-sm print:shadow-none print:border-none print:p-0">
      <div className="text-center border-b border-dashed border-black pb-2.5 mb-2.5">
        <p className="text-sm font-bold tracking-wider uppercase">{settings.hotelName}</p>
        <p className="text-[10px] tracking-widest uppercase">HOTEL &amp; RESORT</p>
        <p className="text-[10px] mt-1">{settings.address}</p>
        <p className="text-[10px]">{settings.phone}</p>
        <p className="text-[10px]">{settings.email}</p>
      </div>

      <div className="space-y-0.5 text-[10px] border-b border-dashed border-black pb-2.5 mb-2.5">
        <div className="flex justify-between">
          <span>Receipt #:</span>
          <span className="font-bold">{receiptNo}</span>
        </div>
        <div className="flex justify-between">
          <span>Booking Ref:</span>
          <span className="font-bold">{invoice.bookingRef}</span>
        </div>
        <div className="flex justify-between">
          <span>Date/Time:</span>
          <span>{format(new Date(payment?.createdAt || invoice.createdAt), 'yyyy-MM-dd HH:mm')}</span>
        </div>
        <div className="flex justify-between">
          <span>Guest:</span>
          <span className="truncate max-w-[44mm] text-right">{invoice.guestName}</span>
        </div>
        <div className="flex justify-between">
          <span>Room:</span>
          <span>
            {invoice.roomNumber} ({invoice.nights}n)
          </span>
        </div>
        <div className="flex justify-between">
          <span>Check-In:</span>
          <span>{invoice.checkIn}</span>
        </div>
        <div className="flex justify-between">
          <span>Check-Out:</span>
          <span>{invoice.checkOut}</span>
        </div>
      </div>

      <div className="border-b border-dashed border-black pb-2.5 mb-2.5">
        <div className="flex justify-between font-bold text-[10px] mb-1">
          <span>ITEM</span>
          <span>AMOUNT</span>
        </div>
        <div className="space-y-1">
          {lines.map((line) => (
            <div key={line.id} className="flex justify-between gap-2 text-[10px]">
              <span className="truncate max-w-[46mm]">{line.description}</span>
              <span className="tabular-nums shrink-0">{formatUsd(line.total)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-1 text-[10px] border-b border-dashed border-black pb-2.5 mb-2.5">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span className="tabular-nums">
            {formatUsd(invoice.subtotal + invoice.additionalCharges)}
          </span>
        </div>
        {invoice.discountAmount > 0 && (
          <div className="flex justify-between">
            <span>Discount</span>
            <span className="tabular-nums">-{formatUsd(invoice.discountAmount)}</span>
          </div>
        )}
        <div className="flex justify-between">
          <span>Tax ({invoice.taxRate}%)</span>
          <span className="tabular-nums">{formatUsd(invoice.taxAmount)}</span>
        </div>
        <div className="flex justify-between">
          <span>Resort Fee</span>
          <span className="tabular-nums">{formatUsd(invoice.resortFee)}</span>
        </div>
        <div className="flex justify-between font-bold text-xs pt-1 border-t border-black">
          <span>TOTAL</span>
          <span className="tabular-nums">{formatUsd(invoice.grandTotal)}</span>
        </div>
        <div className="flex justify-between">
          <span>Amount Paid</span>
          <span className="tabular-nums">
            {formatUsd(payment ? payment.amount : invoice.amountPaid)}
          </span>
        </div>
        <div className="flex justify-between font-bold">
          <span>Balance Due</span>
          <span className="tabular-nums">{formatUsd(invoice.balanceDue)}</span>
        </div>
      </div>

      <div className="space-y-0.5 text-[10px] border-b border-dashed border-black pb-2.5 mb-2.5">
        <div className="flex justify-between">
          <span>Payment Method:</span>
          <span className="uppercase">{(payment?.method || 'FOLIO').replace('_', ' ')}</span>
        </div>
        <div className="flex justify-between">
          <span>Payment Status:</span>
          <span className="uppercase font-bold">{invoice.paymentStatus}</span>
        </div>
        {payment?.transactionRef && (
          <div className="flex justify-between">
            <span>Txn Ref:</span>
            <span>{payment.transactionRef}</span>
          </div>
        )}
      </div>

      <div className="text-center text-[10px] space-y-1 pt-1">
        <p className="font-bold">Thank you for choosing {settings.hotelName}.</p>
        <p>We hope to welcome you back to Big Sur soon.</p>
        {(invoice.isDemo || payment?.isDemo) && (
          <p className="text-[9px] pt-1">DEMO RECEIPT · SIMULATED TRANSACTION</p>
        )}
      </div>
    </div>
  );
};
