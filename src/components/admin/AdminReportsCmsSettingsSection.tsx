import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CloudUpload, Download, Printer, RotateCcw, Save } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useHotelData } from '../../context/HotelDataContext';
import { useToast } from '../../context/ToastContext';
import { formatUsd } from '../../lib/bookingEngine';
import { exportCsvReport } from '../../lib/pdfGenerator';

const PIE_COLORS = ['#C6A66B', '#101B2D', '#2D6A4F', '#8B9099', '#B91C1C'];

export const AdminReportsSection: React.FC = () => {
  const { reservations, payments, invoices, rooms, settings } = useHotelData();
  const { showToast } = useToast();

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const scopedReservations = useMemo(() => {
    return reservations.filter((r) => {
      if (startDate && r.checkIn < startDate) return false;
      if (endDate && r.checkIn > endDate) return false;
      return true;
    });
  }, [endDate, reservations, startDate]);

  const metrics = useMemo(() => {
    const active = scopedReservations.filter((r) => !['cancelled', 'no_show'].includes(r.status));
    const grossBooked = active.reduce((sum, r) => sum + r.grandTotal, 0);
    const totalNights = active.reduce((sum, r) => sum + r.nights, 0);
    const collected = payments.reduce(
      (sum, p) => sum + (p.type === 'refund' ? -p.amount : p.amount),
      0
    );
    const outstanding = invoices.reduce((sum, inv) => sum + Math.max(0, inv.balanceDue), 0);
    const avgRate = totalNights > 0 ? grossBooked / totalNights : 0;
    const occupiedRooms = rooms.filter((r) => r.status === 'occupied').length;
    const occPercent = rooms.length > 0 ? Math.round((occupiedRooms / rooms.length) * 100) : 0;

    return {
      grossBooked,
      totalNights,
      collected,
      outstanding,
      avgRate,
      occPercent,
      bookingCount: scopedReservations.length,
    };
  }, [invoices, payments, rooms, scopedReservations]);

  const statusBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    scopedReservations.forEach((r) => {
      counts[r.status] = (counts[r.status] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({
      name: name.replace('_', ' '),
      value,
    }));
  }, [scopedReservations]);

  const categoryRevenue = useMemo(() => {
    const map: Record<string, { category: string; revenue: number }> = {};
    scopedReservations.forEach((r) => {
      if (r.status === 'cancelled' || r.status === 'no_show') return;
      if (!map[r.categoryName]) {
        map[r.categoryName] = { category: r.categoryName, revenue: 0 };
      }
      map[r.categoryName].revenue += r.grandTotal;
    });
    return Object.values(map);
  }, [scopedReservations]);

  const unpaidInvoices = useMemo(
    () => invoices.filter((inv) => inv.balanceDue > 0),
    [invoices]
  );

  const handleExportCsv = () => {
    exportCsvReport(
      `grandhaven-financial-report-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Booking Ref', 'Guest', 'Room', 'Category', 'Check-In', 'Check-Out', 'Nights', 'Source', 'Status', 'Total USD'],
      scopedReservations.map((r) => [
        r.bookingRef,
        r.guestName,
        r.roomNumber,
        r.categoryName,
        r.checkIn,
        r.checkOut,
        r.nights,
        r.source,
        r.status,
        r.grandTotal.toFixed(2),
      ])
    );
    showToast('CSV Exported', 'Financial and reservation report downloaded.');
  };

  return (
    <div className="space-y-6">
      {/* Filter & Export Bar */}
      <div className="no-print rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div>
            <label className="block font-semibold uppercase tracking-wider mb-1">From Check-In</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15"
            />
          </div>
          <div>
            <label className="block font-semibold uppercase tracking-wider mb-1">To Check-In</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15"
            />
          </div>
          {(startDate || endDate) && (
            <button
              type="button"
              onClick={() => {
                setStartDate('');
                setEndDate('');
              }}
              className="mt-5 px-3 py-2 rounded-lg border border-[#101B2D]/15 dark:border-white/15"
            >
              Clear Dates
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#101B2D]/20 dark:border-white/20 text-xs font-semibold uppercase tracking-wider hover:border-[#C6A66B]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Report Header for Print */}
      <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6">
        <div className="mb-6">
          <p className="text-xs uppercase tracking-[0.2em] text-[#9A7B3E] dark:text-[#C6A66B] font-semibold">
            {settings.hotelName} · Financial &amp; Occupancy Summary
          </p>
          <h3 className="font-display text-2xl font-semibold mt-1">Performance Report</h3>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="p-4 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D]">
            <p className="text-xs text-[#5C6470]">Gross Booked</p>
            <p className="font-mono-tabular text-xl font-semibold mt-1">
              {formatUsd(metrics.grossBooked)}
            </p>
          </div>
          <div className="p-4 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D]">
            <p className="text-xs text-[#5C6470]">Net Collected</p>
            <p className="font-mono-tabular text-xl font-semibold mt-1 text-emerald-700 dark:text-emerald-400">
              {formatUsd(metrics.collected)}
            </p>
          </div>
          <div className="p-4 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D]">
            <p className="text-xs text-[#5C6470]">Outstanding Balances</p>
            <p className="font-mono-tabular text-xl font-semibold mt-1 text-amber-700 dark:text-amber-400">
              {formatUsd(metrics.outstanding)}
            </p>
          </div>
          <div className="p-4 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D]">
            <p className="text-xs text-[#5C6470]">Room Nights Sold</p>
            <p className="font-mono-tabular text-xl font-semibold mt-1">{metrics.totalNights}</p>
          </div>
          <div className="p-4 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D]">
            <p className="text-xs text-[#5C6470]">Avg Nightly Yield</p>
            <p className="font-mono-tabular text-xl font-semibold mt-1">
              {formatUsd(metrics.avgRate)}
            </p>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6">
          <h4 className="font-display text-xl font-semibold mb-4">Revenue by Suite Category</h4>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryRevenue}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                <XAxis dataKey="category" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val) => formatUsd(Number(val ?? 0))} />
                <Bar dataKey="revenue" fill="#C6A66B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6">
          <h4 className="font-display text-xl font-semibold mb-4">Reservation Status Mix</h4>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusBreakdown}
                  dataKey="value"
                  nameKey="name"
                  outerRadius={88}
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {statusBreakdown.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Outstanding Balance Table */}
      <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 overflow-hidden">
        <div className="px-6 py-4 border-b border-[#101B2D]/10 dark:border-white/10">
          <h4 className="font-display text-xl font-semibold">Outstanding Guest Balances</h4>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#101B2D]/10 dark:border-white/10 text-xs uppercase tracking-wider text-[#5C6470]">
              <tr>
                <th className="py-3 px-4">Invoice #</th>
                <th className="py-3 px-4">Guest</th>
                <th className="py-3 px-4">Due Date</th>
                <th className="py-3 px-4 text-right">Grand Total</th>
                <th className="py-3 px-4 text-right">Balance Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#101B2D]/10 dark:divide-white/10">
              {unpaidInvoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="py-3 px-4 font-mono-tabular text-xs font-semibold">
                    {inv.invoiceNumber}
                  </td>
                  <td className="py-3 px-4">{inv.guestName}</td>
                  <td className="py-3 px-4 font-mono-tabular text-xs">{inv.dueDate}</td>
                  <td className="py-3 px-4 text-right font-mono-tabular">
                    {formatUsd(inv.grandTotal)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono-tabular font-semibold text-amber-700 dark:text-amber-400">
                    {formatUsd(inv.balanceDue)}
                  </td>
                </tr>
              ))}
              {unpaidInvoices.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs text-[#5C6470]">
                    All guest folios are settled in full.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const AdminContentSection: React.FC = () => {
  const { settings, updateSettings } = useHotelData();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    tagline: settings.tagline,
    heroHeadline: settings.heroHeadline,
    heroSubheading: settings.heroSubheading,
    aboutStory: settings.aboutStory,
    socialInstagram: settings.socialInstagram || '',
    socialFacebook: settings.socialFacebook || '',
    socialX: settings.socialX || '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings(form);
    showToast('Website Content Published', 'Public homepage & About Us content updated.');
  };

  return (
    <div className="max-w-3xl rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6 sm:p-8">
      <h3 className="font-display text-2xl font-semibold mb-1">Website Content Management</h3>
      <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1] mb-6">
        Live-edit public hero copy, brand tagline, About Us story, and social media links.
      </p>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
            Brand Tagline
          </label>
          <input
            type="text"
            value={form.tagline}
            onChange={(e) => setForm({ ...form, tagline: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
            Hero Headline
          </label>
          <input
            type="text"
            value={form.heroHeadline}
            onChange={(e) => setForm({ ...form, heroHeadline: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
            Hero Subheading
          </label>
          <textarea
            rows={2}
            value={form.heroSubheading}
            onChange={(e) => setForm({ ...form, heroSubheading: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
            About Us Estate Story
          </label>
          <textarea
            rows={4}
            value={form.aboutStory}
            onChange={(e) => setForm({ ...form, aboutStory: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
              Instagram URL
            </label>
            <input
              type="url"
              value={form.socialInstagram}
              onChange={(e) => setForm({ ...form, socialInstagram: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
              Facebook URL
            </label>
            <input
              type="url"
              value={form.socialFacebook}
              onChange={(e) => setForm({ ...form, socialFacebook: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
              X / Dispatch URL
            </label>
            <input
              type="url"
              value={form.socialX}
              onChange={(e) => setForm({ ...form, socialX: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-xs"
            />
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider"
        >
          <Save className="w-3.5 h-3.5" />
          <span>Publish Website Content</span>
        </button>
      </form>
    </div>
  );
};

export const AdminSettingsSection: React.FC = () => {
  const { user, authMode } = useAuth();
  const { settings, updateSettings, syncDemoCatalogToCloud, resetDemoData } = useHotelData();
  const { showToast } = useToast();

  const [form, setForm] = useState({ ...settings });
  const [seeding, setSeeding] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings({
      ...form,
      taxRatePercent: Number(form.taxRatePercent),
      resortFeePerNight: Number(form.resortFeePerNight),
      mapLat: Number(form.mapLat),
      mapLng: Number(form.mapLng),
    });
    showToast('Settings Saved', 'Hotel tax rates, fees, print preferences, and property info updated.');
  };

  const handleCloudSeed = async () => {
    setSeeding(true);
    try {
      await syncDemoCatalogToCloud();
      showToast('Cloud Seed Complete', 'Rooms, menu, staff, offers, and settings synced to Firestore.');
    } catch (err) {
      showToast('Cloud Sync Notice', err instanceof Error ? err.message : 'Unable to sync.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6 sm:p-8">
        <h3 className="font-display text-2xl font-semibold mb-1">Property &amp; Billing Settings</h3>
        <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1] mb-6">
          Configure USD tax rates, nightly resort amenity fees, print formats, and Big Sur map coordinates.
        </p>

        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                Hotel Name
              </label>
              <input
                type="text"
                value={form.hotelName}
                onChange={(e) => setForm({ ...form, hotelName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                Address
              </label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                Phone
              </label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                Email
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                Currency
              </label>
              <input
                type="text"
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                Tax Rate (%)
              </label>
              <input
                type="number"
                step="0.1"
                value={form.taxRatePercent}
                onChange={(e) =>
                  setForm({ ...form, taxRatePercent: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                Resort Fee / Night ($)
              </label>
              <input
                type="number"
                value={form.resortFeePerNight}
                onChange={(e) =>
                  setForm({ ...form, resortFeePerNight: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                Check-In Time
              </label>
              <input
                type="text"
                value={form.checkInTime}
                onChange={(e) => setForm({ ...form, checkInTime: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                Check-Out Time
              </label>
              <input
                type="text"
                value={form.checkOutTime}
                onChange={(e) => setForm({ ...form, checkOutTime: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                Invoice Prefix
              </label>
              <input
                type="text"
                value={form.invoicePrefix}
                onChange={(e) => setForm({ ...form, invoicePrefix: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                Receipt Prefix
              </label>
              <input
                type="text"
                value={form.receiptPrefix}
                onChange={(e) => setForm({ ...form, receiptPrefix: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                Default Print Format
              </label>
              <select
                value={form.defaultPrintFormat}
                onChange={(e) =>
                  setForm({
                    ...form,
                    defaultPrintFormat: e.target.value as 'a4' | 'thermal',
                  })
                }
                className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
              >
                <option value="a4">A4 Hotel Invoice</option>
                <option value="thermal">80mm Thermal Receipt</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                Map Latitude
              </label>
              <input
                type="number"
                step="0.0001"
                value={form.mapLat}
                onChange={(e) => setForm({ ...form, mapLat: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                Map Longitude
              </label>
              <input
                type="number"
                step="0.0001"
                value={form.mapLng}
                onChange={(e) => setForm({ ...form, mapLng: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
              Cancellation Policy Text
            </label>
            <textarea
              rows={2}
              value={form.cancellationPolicy}
              onChange={(e) => setForm({ ...form, cancellationPolicy: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
            />
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Hotel Settings</span>
          </button>
        </form>
      </div>

      {/* Cloud Firestore & Demo Data Controls */}
      <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h4 className="font-display text-xl font-semibold">Data Synchronization &amp; Demo Reset</h4>
          <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1] mt-1">
            {authMode === 'firebase'
              ? 'Connected to Cloud Firestore. Super Admins can seed initial catalog collections.'
              : 'Running in Local Demonstration Mode (browser localStorage).'}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {authMode === 'firebase' && user?.role === 'super_admin' && (
            <button
              type="button"
              disabled={seeding}
              onClick={handleCloudSeed}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider disabled:opacity-50"
            >
              <CloudUpload className="w-3.5 h-3.5" />
              <span>{seeding ? 'Syncing...' : 'Sync Catalog to Firestore'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              resetDemoData();
              showToast('Demo Reset', 'Local demonstration hotel records restored to default seed.');
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-red-600/30 text-red-700 dark:text-red-400 text-xs font-semibold uppercase tracking-wider hover:bg-red-500/10"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Local Demo Data</span>
          </button>
        </div>
      </div>
    </div>
  );
};
