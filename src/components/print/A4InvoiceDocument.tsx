import React from 'react';
import { format } from 'date-fns';
import { HotelSettings, Invoice, InvoiceItem, Payment } from '../../types/hotel';
import { formatUsd } from '../../lib/bookingEngine';

interface A4InvoiceDocumentProps {
  invoice: Invoice;
  items: InvoiceItem[];
  payments: Payment[];
  settings: HotelSettings;
}

export const A4InvoiceDocument: React.FC<A4InvoiceDocumentProps> = ({
  invoice,
  items,
  payments,
  settings,
}) => {
  const taxableAmount = Math.max(
    0,
    invoice.subtotal + invoice.additionalCharges - invoice.discountAmount
  );

  return (
    <div className="print-document-a4 bg-white text-[#101B2D] p-8 sm:p-10 max-w-[210mm] mx-auto border border-[#101B2D]/15 shadow-sm print:shadow-none print:border-none print:p-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 border-b-2 border-[#101B2D] pb-6">
        <div>
          <p className="font-display text-3xl font-semibold tracking-wide text-[#101B2D]">
            {settings.hotelName}
          </p>
          <p className="text-[11px] tracking-[0.22em] uppercase text-[#9A7B3E] font-semibold mt-0.5">
            HOTEL &amp; RESORT · COASTAL CALIFORNIA
          </p>
          <div className="mt-3 text-xs text-[#4A5568] space-y-0.5">
            <p>{settings.address}</p>
            <p>
              {settings.phone} · {settings.email}
            </p>
            <p>{settings.website}</p>
          </div>
        </div>
        <div className="sm:text-right">
          <h1 className="font-display text-3xl font-semibold tracking-wider text-[#101B2D]">
            INVOICE
          </h1>
          <p className="font-mono-tabular text-sm font-semibold text-[#101B2D] mt-1">
            {invoice.invoiceNumber}
          </p>
          <p className="text-xs uppercase tracking-wider text-[#4A5568] mt-1">
            Status: <span className="font-semibold text-[#101B2D]">{invoice.paymentStatus}</span>
          </p>
        </div>
      </div>

      {/* Invoice, Guest & Room Information */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 py-6 border-b border-slate-200 text-xs">
        <div className="space-y-1">
          <p className="font-semibold uppercase tracking-wider text-[#9A7B3E] mb-2">
            Guest Information
          </p>
          <p className="font-semibold text-sm text-[#101B2D]">{invoice.guestName}</p>
          <p className="text-[#4A5568]">{invoice.guestEmail}</p>
          <p className="text-[#4A5568]">{invoice.guestPhone}</p>
          {invoice.guestAddress && <p className="text-[#4A5568]">{invoice.guestAddress}</p>}
        </div>

        <div className="space-y-1">
          <p className="font-semibold uppercase tracking-wider text-[#9A7B3E] mb-2">
            Room Information
          </p>
          <p className="text-[#101B2D]">
            <span className="font-semibold">Room:</span> {invoice.roomNumber} · {invoice.roomCategory}
          </p>
          <p className="text-[#4A5568]">
            <span className="font-semibold text-[#101B2D]">Bed Type:</span> {invoice.bedType}
          </p>
          <p className="text-[#4A5568]">
            <span className="font-semibold text-[#101B2D]">Guests:</span> {invoice.guestsCount} ·{' '}
            <span className="font-semibold text-[#101B2D]">Nights:</span> {invoice.nights}
          </p>
        </div>

        <div className="space-y-1">
          <p className="font-semibold uppercase tracking-wider text-[#9A7B3E] mb-2">
            Invoice Details
          </p>
          <p className="text-[#4A5568]">
            <span className="font-semibold text-[#101B2D]">Booking Ref:</span>{' '}
            <span className="font-mono-tabular">{invoice.bookingRef}</span>
          </p>
          <p className="text-[#4A5568]">
            <span className="font-semibold text-[#101B2D]">Invoice Date:</span>{' '}
            {format(new Date(invoice.createdAt), 'MMM dd, yyyy')}
          </p>
          <p className="text-[#4A5568]">
            <span className="font-semibold text-[#101B2D]">Check-In:</span> {invoice.checkIn}
          </p>
          <p className="text-[#4A5568]">
            <span className="font-semibold text-[#101B2D]">Check-Out:</span> {invoice.checkOut}
          </p>
          <p className="text-[#4A5568]">
            <span className="font-semibold text-[#101B2D]">Payment Due:</span> {invoice.dueDate}
          </p>
        </div>
      </div>

      {/* Itemized Billing Table */}
      <div className="py-6">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b-2 border-[#101B2D] text-[#101B2D] uppercase tracking-wider">
              <th className="py-2.5 pr-4 font-semibold">Description</th>
              <th className="py-2.5 px-3 font-semibold text-right">Quantity</th>
              <th className="py-2.5 px-3 font-semibold text-right">Unit Price (USD)</th>
              <th className="py-2.5 pl-3 font-semibold text-right">Total (USD)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {items.length > 0 ? (
              items.map((item) => (
                <tr key={item.id}>
                  <td className="py-3 pr-4">
                    <p className="font-medium text-[#101B2D]">{item.description}</p>
                    <p className="text-[11px] text-[#64748B] capitalize">
                      {item.category.replace('_', ' ')}
                    </p>
                  </td>
                  <td className="py-3 px-3 text-right font-mono-tabular">{item.quantity}</td>
                  <td className="py-3 px-3 text-right font-mono-tabular">
                    {formatUsd(item.unitPrice)}
                  </td>
                  <td className="py-3 pl-3 text-right font-mono-tabular font-medium">
                    {formatUsd(item.total)}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td className="py-3 pr-4 font-medium text-[#101B2D]">
                  Room Charges — {invoice.roomCategory} (Room {invoice.roomNumber})
                </td>
                <td className="py-3 px-3 text-right font-mono-tabular">{invoice.nights}</td>
                <td className="py-3 px-3 text-right font-mono-tabular">
                  {formatUsd(invoice.subtotal / Math.max(1, invoice.nights))}
                </td>
                <td className="py-3 pl-3 text-right font-mono-tabular font-medium">
                  {formatUsd(invoice.subtotal)}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Totals & Payment Summary */}
      <div className="print-avoid-break grid grid-cols-1 sm:grid-cols-2 gap-8 pt-4 border-t border-slate-200 text-xs">
        <div>
          <p className="font-semibold uppercase tracking-wider text-[#9A7B3E] mb-2">
            Payment History
          </p>
          {payments.length === 0 ? (
            <p className="text-[#64748B]">No payment transactions recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {payments.map((p) => (
                <div key={p.id} className="border-b border-slate-100 pb-1.5">
                  <div className="flex justify-between font-medium text-[#101B2D]">
                    <span>
                      {p.method.replace('_', ' ').toUpperCase()} · {p.type.toUpperCase()}
                    </span>
                    <span className="font-mono-tabular">{formatUsd(p.amount)}</span>
                  </div>
                  <p className="text-[11px] text-[#64748B] font-mono-tabular">
                    Ref: {p.transactionRef} · {format(new Date(p.createdAt), 'MMM dd, yyyy')} ·{' '}
                    {p.status}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between">
            <span className="text-[#4A5568]">Room Subtotal</span>
            <span className="font-mono-tabular">{formatUsd(invoice.subtotal)}</span>
          </div>
          {invoice.additionalCharges > 0 && (
            <div className="flex justify-between">
              <span className="text-[#4A5568]">Additional &amp; Dining Charges</span>
              <span className="font-mono-tabular">{formatUsd(invoice.additionalCharges)}</span>
            </div>
          )}
          {invoice.discountAmount > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>Promotional Discount</span>
              <span className="font-mono-tabular">-{formatUsd(invoice.discountAmount)}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-[#4A5568]">Taxable Amount</span>
            <span className="font-mono-tabular">{formatUsd(taxableAmount)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#4A5568]">Occupancy Tax ({invoice.taxRate}%)</span>
            <span className="font-mono-tabular">{formatUsd(invoice.taxAmount)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#4A5568]">Resort Amenity Fee</span>
            <span className="font-mono-tabular">{formatUsd(invoice.resortFee)}</span>
          </div>
          <div className="flex justify-between pt-2 border-t border-[#101B2D] font-bold text-sm text-[#101B2D]">
            <span>Grand Total</span>
            <span className="font-mono-tabular">{formatUsd(invoice.grandTotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#4A5568]">Amount Paid</span>
            <span className="font-mono-tabular text-emerald-700">
              {formatUsd(invoice.amountPaid)}
            </span>
          </div>
          <div className="flex justify-between font-semibold text-sm pt-1 border-t border-slate-200">
            <span>Outstanding Balance</span>
            <span className="font-mono-tabular">{formatUsd(invoice.balanceDue)}</span>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="print-avoid-break mt-8 pt-6 border-t border-slate-200 text-[11px] text-[#64748B] space-y-4">
        <div>
          <p className="font-semibold text-[#101B2D] mb-0.5">
            Hotel Cancellation Policy &amp; Terms
          </p>
          <p>{settings.cancellationPolicy}</p>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-4">
          <div>
            <div className="w-48 border-b border-slate-400 h-6" />
            <p className="mt-1">Authorized Hotel Signature</p>
          </div>
          <div className="sm:text-right">
            <p className="font-display text-base italic text-[#101B2D]">
              Thank you for choosing {settings.hotelName}.
            </p>
            {invoice.isDemo && (
              <p className="text-[10px] text-[#64748B] mt-0.5">
                Portfolio Demonstration Record — Simulated transaction, not a live financial charge.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
