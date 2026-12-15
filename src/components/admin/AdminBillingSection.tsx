import React, { useEffect, useMemo, useState } from 'react';
import { format } from 'date-fns';
import {
  CreditCard,
  Download,
  FileText,
  Plus,
  Printer,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { StatusLabel } from '../StatusLabel';
import { useAuth } from '../../context/AuthContext';
import { useHotelData } from '../../context/HotelDataContext';
import { useToast } from '../../context/ToastContext';
import { formatUsd } from '../../lib/bookingEngine';
import { downloadA4InvoicePdf, downloadThermalReceiptPdf } from '../../lib/pdfGenerator';
import { Invoice, Payment, PaymentMethod } from '../../types/hotel';

interface AdminPaymentsSectionProps {
  preselectedInvoiceId?: string | null;
  onOpenPrint: (invoice: Invoice, formatMode: 'a4' | 'thermal', focusedPayment?: Payment | null) => void;
}

export const AdminPaymentsSection: React.FC<AdminPaymentsSectionProps> = ({
  preselectedInvoiceId,
  onOpenPrint,
}) => {
  const { authMode } = useAuth();
  const { invoices, payments, invoiceItems, settings, recordPayment } = useHotelData();
  const { showToast } = useToast();

  const unpaidOrPartial = useMemo(
    () => invoices.filter((inv) => inv.balanceDue > 0 || inv.id === preselectedInvoiceId),
    [invoices, preselectedInvoiceId]
  );

  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string>(
    preselectedInvoiceId || unpaidOrPartial[0]?.id || invoices[0]?.id || ''
  );
  const [amount, setAmount] = useState<string>('');
  const [method, setMethod] = useState<PaymentMethod>('card');
  const [txType, setTxType] = useState<'payment' | 'refund'>('payment');
  const [transactionRef, setTransactionRef] = useState('');
  const [notes, setNotes] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (preselectedInvoiceId) {
      setSelectedInvoiceId(preselectedInvoiceId);
      const target = invoices.find((i) => i.id === preselectedInvoiceId);
      if (target && target.balanceDue > 0) {
        setAmount(String(target.balanceDue));
      }
    }
  }, [invoices, preselectedInvoiceId]);

  const activeInvoice = invoices.find((i) => i.id === selectedInvoiceId);

  const handleSelectInvoice = (invId: string) => {
    setSelectedInvoiceId(invId);
    const inv = invoices.find((i) => i.id === invId);
    if (inv) {
      setAmount(inv.balanceDue > 0 ? String(inv.balanceDue) : String(inv.grandTotal));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!selectedInvoiceId || Number.isNaN(numericAmount) || numericAmount <= 0) {
      showToast('Invalid Amount', 'Enter a valid payment amount greater than zero.', 'error');
      return;
    }
    try {
      const payment = await recordPayment({
        invoiceId: selectedInvoiceId,
        amount: numericAmount,
        method,
        type: txType,
        transactionRef,
        notes,
      });
      showToast(
        txType === 'refund' ? 'Refund Recorded' : 'Payment Recorded',
        `${payment.receiptNumber} · ${formatUsd(payment.amount)} recorded.`
      );
      setTransactionRef('');
      setNotes('');
    } catch (err) {
      showToast('Payment Error', err instanceof Error ? err.message : 'Unable to record payment.', 'error');
    }
  };

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return payments;
    return payments.filter((p) =>
      `${p.receiptNumber} ${p.guestName} ${p.transactionRef} ${p.method}`.toLowerCase().includes(q)
    );
  }, [payments, search]);

  return (
    <div className="space-y-8">
      {authMode === 'demo' && (
        <div className="p-4 rounded-xl bg-white dark:bg-[#171A21] border border-[#C6A66B]/40 flex items-center gap-3 text-xs text-[#5C6470] dark:text-[#A0A6B1]">
          <ShieldCheck className="w-4 h-4 text-[#C6A66B] shrink-0" />
          <span>
            <strong>Demonstration Ledger:</strong> Recorded payments and refunds update local demonstration folios and receipts. No live card processing occurs.
          </span>
        </div>
      )}

      {/* Record Payment / Refund Form */}
      <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6">
        <h3 className="font-display text-2xl font-semibold mb-4 flex items-center gap-2">
          <CreditCard className="w-5 h-5 text-[#C6A66B]" />
          <span>Record Payment or Refund</span>
        </h3>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4 items-end">
          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
              Invoice / Folio
            </label>
            <select
              value={selectedInvoiceId}
              onChange={(e) => handleSelectInvoice(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
            >
              {invoices.map((inv) => (
                <option key={inv.id} value={inv.id}>
                  {inv.invoiceNumber} — {inv.guestName} (Due: {formatUsd(inv.balanceDue)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
              Transaction Type
            </label>
            <select
              value={txType}
              onChange={(e) => setTxType(e.target.value as 'payment' | 'refund')}
              className="w-full px-3 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
            >
              <option value="payment">Payment Received</option>
              <option value="refund">Refund Issued</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
              Method
            </label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as PaymentMethod)}
              className="w-full px-3 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
            >
              <option value="card">Card</option>
              <option value="cash">Cash</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="online">Online Gateway</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
              Amount (USD)
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={activeInvoice ? String(activeInvoice.balanceDue) : '0.00'}
              className="w-full px-3 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm font-mono-tabular"
            />
          </div>

          <div>
            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider hover:opacity-90"
            >
              Post Entry
            </button>
          </div>

          <div className="lg:col-span-3">
            <input
              type="text"
              value={transactionRef}
              onChange={(e) => setTransactionRef(e.target.value)}
              placeholder="Transaction reference (optional, auto-generated if empty)"
              className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-xs"
            />
          </div>
          <div className="lg:col-span-3">
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Internal cashier note (e.g. Check-in deposit or terminal batch #)"
              className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-xs"
            />
          </div>
        </form>
      </div>

      {/* Payment Ledger */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-2xl font-semibold">Payment Transaction Ledger</h3>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#8B9099] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search receipt #, guest, ref..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-white dark:bg-[#171A21] border border-[#101B2D]/15 dark:border-white/15 text-sm"
            />
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#101B2D]/10 dark:border-white/10 text-xs uppercase tracking-wider text-[#5C6470] dark:text-[#A0A6B1]">
              <tr>
                <th className="py-3.5 px-4">Receipt #</th>
                <th className="py-3.5 px-4">Guest</th>
                <th className="py-3.5 px-4">Method</th>
                <th className="py-3.5 px-4">Reference</th>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4 text-right">Amount</th>
                <th className="py-3.5 px-4 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#101B2D]/10 dark:divide-white/10">
              {filteredPayments.map((pay) => {
                const inv = invoices.find((i) => i.id === pay.invoiceId);
                return (
                  <tr key={pay.id}>
                    <td className="py-3.5 px-4 font-mono-tabular text-xs font-semibold">
                      {pay.receiptNumber}
                    </td>
                    <td className="py-3.5 px-4">{pay.guestName}</td>
                    <td className="py-3.5 px-4 uppercase text-xs">
                      {pay.method.replace('_', ' ')} · {pay.type}
                    </td>
                    <td className="py-3.5 px-4 font-mono-tabular text-xs text-[#5C6470]">
                      {pay.transactionRef}
                    </td>
                    <td className="py-3.5 px-4 font-mono-tabular text-xs">
                      {format(new Date(pay.createdAt), 'MMM dd, yyyy')}
                    </td>
                    <td
                      className={`py-3.5 px-4 text-right font-mono-tabular font-semibold ${
                        pay.type === 'refund' ? 'text-red-600' : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {pay.type === 'refund' ? '-' : ''}
                      {formatUsd(pay.amount)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {inv && (
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenPrint(inv, 'thermal', pay)}
                            className="px-2.5 py-1 rounded border border-[#101B2D]/15 dark:border-white/15 text-xs hover:border-[#C6A66B]"
                          >
                            80mm Print
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              downloadThermalReceiptPdf(
                                inv,
                                invoiceItems.filter((it) => it.invoiceId === inv.id),
                                pay,
                                settings
                              )
                            }
                            className="px-2.5 py-1 rounded bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold"
                          >
                            PDF
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

interface AdminInvoicesSectionProps {
  onOpenPrint: (invoice: Invoice, formatMode: 'a4' | 'thermal') => void;
}

export const AdminInvoicesSection: React.FC<AdminInvoicesSectionProps> = ({ onOpenPrint }) => {
  const { invoices, invoiceItems, payments, settings, addExtraChargeToInvoice } = useHotelData();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [chargeTarget, setChargeTarget] = useState<Invoice | null>(null);
  const [chargeForm, setChargeForm] = useState({
    category: 'extra_service' as 'extra_service' | 'restaurant' | 'additional_fee',
    description: '',
    quantity: 1,
    unitPrice: 85,
  });

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (statusFilter !== 'all' && inv.paymentStatus !== statusFilter) return false;
      if (q) {
        const hay = `${inv.invoiceNumber} ${inv.bookingRef} ${inv.guestName} ${inv.roomNumber}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [invoices, search, statusFilter]);

  const handleAddCharge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chargeTarget || !chargeForm.description.trim()) return;
    await addExtraChargeToInvoice({
      invoiceId: chargeTarget.id,
      category: chargeForm.category,
      description: chargeForm.description.trim(),
      quantity: Number(chargeForm.quantity),
      unitPrice: Number(chargeForm.unitPrice),
    });
    showToast('Folio Charge Added', `Added ${chargeForm.description} to ${chargeTarget.invoiceNumber}.`);
    setChargeTarget(null);
    setChargeForm({ category: 'extra_service', description: '', quantity: 1, unitPrice: 85 });
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-[#8B9099] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice #, booking ref, guest..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
        >
          <option value="all">All Payment Statuses</option>
          <option value="unpaid">Unpaid</option>
          <option value="partial">Partial Paid</option>
          <option value="paid">Paid in Full</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#101B2D]/10 dark:border-white/10 text-xs uppercase tracking-wider text-[#5C6470] dark:text-[#A0A6B1]">
            <tr>
              <th className="py-3.5 px-4">Invoice #</th>
              <th className="py-3.5 px-4">Guest &amp; Ref</th>
              <th className="py-3.5 px-4">Stay</th>
              <th className="py-3.5 px-4 text-right">Total</th>
              <th className="py-3.5 px-4 text-right">Balance Due</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-4 text-right">Folio &amp; Print Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#101B2D]/10 dark:divide-white/10">
            {filteredInvoices.map((inv) => {
              const items = invoiceItems.filter((it) => it.invoiceId === inv.id);
              const invPays = payments.filter((p) => p.invoiceId === inv.id);
              return (
                <tr key={inv.id}>
                  <td className="py-3.5 px-4 font-mono-tabular text-xs font-semibold">
                    {inv.invoiceNumber}
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-medium">{inv.guestName}</p>
                    <p className="text-xs font-mono-tabular text-[#5C6470] dark:text-[#A0A6B1]">
                      {inv.bookingRef} · Rm {inv.roomNumber}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 font-mono-tabular text-xs">
                    {inv.checkIn} → {inv.checkOut}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-tabular font-medium">
                    {formatUsd(inv.grandTotal)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-tabular font-semibold">
                    {formatUsd(inv.balanceDue)}
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusLabel status={inv.paymentStatus} />
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="inline-flex flex-wrap justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setChargeTarget(inv)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#101B2D]/15 dark:border-white/15 text-xs hover:border-[#C6A66B]"
                        title="Add Extra Folio Charge"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Charge</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenPrint(inv, 'a4')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#101B2D]/15 dark:border-white/15 text-xs hover:border-[#C6A66B]"
                      >
                        <Printer className="w-3 h-3" />
                        <span>A4</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenPrint(inv, 'thermal')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#101B2D]/15 dark:border-white/15 text-xs hover:border-[#C6A66B]"
                      >
                        <FileText className="w-3 h-3" />
                        <span>80mm</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadA4InvoicePdf(inv, items, invPays, settings)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold"
                      >
                        <Download className="w-3 h-3" />
                        <span>PDF</span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add Extra Folio Charge Modal */}
      {chargeTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setChargeTarget(null)}
        >
          <div
            className="max-w-md w-full rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#101B2D]/10 dark:border-white/10 pb-3">
              <div>
                <h3 className="font-display text-2xl font-semibold">Add Folio Charge</h3>
                <p className="text-xs text-[#5C6470]">
                  {chargeTarget.invoiceNumber} · {chargeTarget.guestName}
                </p>
              </div>
              <button type="button" onClick={() => setChargeTarget(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddCharge} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Category</label>
                <select
                  value={chargeForm.category}
                  onChange={(e) =>
                    setChargeForm({
                      ...chargeForm,
                      category: e.target.value as 'extra_service' | 'restaurant' | 'additional_fee',
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                >
                  <option value="extra_service">Spa / Extra Service</option>
                  <option value="restaurant">Oceanis Dining / Room Service</option>
                  <option value="additional_fee">Additional Fee / Transfer</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Description *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Redwood Cedar Hot Stone Massage"
                  value={chargeForm.description}
                  onChange={(e) => setChargeForm({ ...chargeForm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Quantity</label>
                  <input
                    type="number"
                    min={1}
                    value={chargeForm.quantity}
                    onChange={(e) =>
                      setChargeForm({ ...chargeForm, quantity: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Unit Price (USD)</label>
                  <input
                    type="number"
                    min={1}
                    step="0.01"
                    value={chargeForm.unitPrice}
                    onChange={(e) =>
                      setChargeForm({ ...chargeForm, unitPrice: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setChargeTarget(null)}
                  className="px-4 py-2 rounded-lg border border-[#101B2D]/15 dark:border-white/15 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider"
                >
                  Add to Invoice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
