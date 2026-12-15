import React, { useMemo } from 'react';
import { format } from 'date-fns';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  BedDouble,
  CalendarCheck,
  DollarSign,
  LogIn,
  LogOut,
  TrendingUp,
} from 'lucide-react';
import { StatusLabel } from '../StatusLabel';
import { useHotelData } from '../../context/HotelDataContext';
import { formatUsd } from '../../lib/bookingEngine';

interface AdminOverviewSectionProps {
  onNavigateModule: (moduleId: string) => void;
}

export const AdminOverviewSection: React.FC<AdminOverviewSectionProps> = ({
  onNavigateModule,
}) => {
  const { reservations, rooms, invoices, payments, activityLogs } = useHotelData();
  const todayStr = format(new Date(), 'yyyy-MM-dd');

  const kpis = useMemo(() => {
    const activeReservations = reservations.filter(
      (r) => !['cancelled', 'no_show'].includes(r.status)
    );
    const todaysCheckIns = reservations.filter(
      (r) => r.checkIn === todayStr && ['pending', 'confirmed', 'checked_in'].includes(r.status)
    ).length;
    const todaysCheckOuts = reservations.filter(
      (r) => r.checkOut === todayStr && ['checked_in', 'checked_out'].includes(r.status)
    ).length;

    const occupiedRooms = rooms.filter((r) => r.status === 'occupied').length;
    const availableRooms = rooms.filter((r) => r.status === 'available').length;
    const occupancyRate = rooms.length > 0 ? Math.round((occupiedRooms / rooms.length) * 100) : 0;

    const totalRevenue = payments
      .filter((p) => p.status !== 'pending')
      .reduce((acc, p) => acc + (p.type === 'refund' ? -p.amount : p.amount), 0);

    const pendingPayments = invoices.reduce((acc, inv) => acc + Math.max(0, inv.balanceDue), 0);
    const avgBookingValue =
      activeReservations.length > 0
        ? activeReservations.reduce((acc, r) => acc + r.grandTotal, 0) / activeReservations.length
        : 0;

    return {
      totalBookings: reservations.length,
      todaysCheckIns,
      todaysCheckOuts,
      availableRooms,
      occupiedRooms,
      occupancyRate,
      totalRevenue,
      pendingPayments,
      avgBookingValue,
    };
  }, [invoices, payments, reservations, rooms, todayStr]);

  const revenueBySource = useMemo(() => {
    const map: Record<string, { source: string; revenue: number; count: number }> = {
      website: { source: 'Website', revenue: 0, count: 0 },
      concierge: { source: 'Concierge', revenue: 0, count: 0 },
      phone: { source: 'Phone', revenue: 0, count: 0 },
      walk_in: { source: 'Walk-In', revenue: 0, count: 0 },
    };
    reservations.forEach((r) => {
      if (r.status === 'cancelled' || r.status === 'no_show') return;
      const bucket = map[r.source] || map.website;
      bucket.revenue += r.grandTotal;
      bucket.count += 1;
    });
    return Object.values(map);
  }, [reservations]);

  const categoryPerformance = useMemo(() => {
    const grouped: Record<string, { category: string; bookings: number; value: number }> = {};
    reservations.forEach((r) => {
      if (r.status === 'cancelled') return;
      if (!grouped[r.categoryName]) {
        grouped[r.categoryName] = { category: r.categoryName.replace(' Room', '').replace(' Suite', ''), bookings: 0, value: 0 };
      }
      grouped[r.categoryName].bookings += 1;
      grouped[r.categoryName].value += r.grandTotal;
    });
    return Object.values(grouped);
  }, [reservations]);

  const recentReservations = reservations.slice(0, 6);

  return (
    <div className="space-y-8">
      {/* KPI Bento Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-5">
          <div className="flex items-center justify-between text-xs uppercase tracking-wider text-[#5C6470] dark:text-[#A0A6B1]">
            <span>Collected Revenue</span>
            <DollarSign className="w-4 h-4 text-[#C6A66B]" />
          </div>
          <p className="font-mono-tabular text-2xl font-semibold mt-2">
            {formatUsd(kpis.totalRevenue)}
          </p>
          <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1] mt-1">
            Pending folios: <span className="font-mono-tabular font-medium text-amber-700 dark:text-amber-400">{formatUsd(kpis.pendingPayments)}</span>
          </p>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-5">
          <div className="flex items-center justify-between text-xs uppercase tracking-wider text-[#5C6470] dark:text-[#A0A6B1]">
            <span>Occupancy &amp; Rooms</span>
            <BedDouble className="w-4 h-4 text-[#C6A66B]" />
          </div>
          <p className="font-mono-tabular text-2xl font-semibold mt-2">{kpis.occupancyRate}%</p>
          <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1] mt-1">
            {kpis.occupiedRooms} occupied · {kpis.availableRooms} available
          </p>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-5">
          <div className="flex items-center justify-between text-xs uppercase tracking-wider text-[#5C6470] dark:text-[#A0A6B1]">
            <span>Today&apos;s Turnovers</span>
            <CalendarCheck className="w-4 h-4 text-[#C6A66B]" />
          </div>
          <div className="mt-2 flex items-baseline gap-4">
            <span className="inline-flex items-center gap-1 font-mono-tabular text-xl font-semibold">
              <LogIn className="w-4 h-4 text-emerald-600" />
              {kpis.todaysCheckIns} In
            </span>
            <span className="inline-flex items-center gap-1 font-mono-tabular text-xl font-semibold">
              <LogOut className="w-4 h-4 text-amber-600" />
              {kpis.todaysCheckOuts} Out
            </span>
          </div>
          <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1] mt-1">
            Total bookings: {kpis.totalBookings}
          </p>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-5">
          <div className="flex items-center justify-between text-xs uppercase tracking-wider text-[#5C6470] dark:text-[#A0A6B1]">
            <span>Average Booking Value</span>
            <TrendingUp className="w-4 h-4 text-[#C6A66B]" />
          </div>
          <p className="font-mono-tabular text-2xl font-semibold mt-2">
            {formatUsd(kpis.avgBookingValue)}
          </p>
          <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1] mt-1">
            Includes tax &amp; nightly resort fees
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-xl font-semibold">Booking Revenue by Channel</h3>
              <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1]">
                Computed live from active &amp; completed stays
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateModule('reports')}
              className="text-xs font-semibold text-[#9A7B3E] dark:text-[#C6A66B] hover:underline"
            >
              Full Reports →
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueBySource}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                <XAxis dataKey="source" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val) => formatUsd(Number(val ?? 0))} />
                <Bar dataKey="revenue" fill="#C6A66B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6">
          <div className="mb-4">
            <h3 className="font-display text-xl font-semibold">Suite Category Gross Volume</h3>
            <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1]">
              USD reservation value grouped by room category
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={categoryPerformance}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val) => formatUsd(Number(val ?? 0))} />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#101B2D"
                  fill="#C6A66B"
                  fillOpacity={0.35}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Reservations & Live Activity Audit Log */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 overflow-hidden">
          <div className="px-6 py-4 border-b border-[#101B2D]/10 dark:border-white/10 flex items-center justify-between">
            <h3 className="font-display text-xl font-semibold">Recent Reservations</h3>
            <button
              type="button"
              onClick={() => onNavigateModule('reservations')}
              className="text-xs font-semibold text-[#9A7B3E] dark:text-[#C6A66B] hover:underline"
            >
              Manage All →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wider text-[#5C6470] dark:text-[#A0A6B1] border-b border-[#101B2D]/10 dark:border-white/10">
                <tr>
                  <th className="py-3 px-5">Ref</th>
                  <th className="py-3 px-5">Guest</th>
                  <th className="py-3 px-5">Room</th>
                  <th className="py-3 px-5">Dates</th>
                  <th className="py-3 px-5 text-right">Total</th>
                  <th className="py-3 px-5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#101B2D]/10 dark:divide-white/10">
                {recentReservations.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 px-5 font-mono-tabular text-xs font-semibold">{r.bookingRef}</td>
                    <td className="py-3 px-5">{r.guestName}</td>
                    <td className="py-3 px-5">Rm {r.roomNumber}</td>
                    <td className="py-3 px-5 font-mono-tabular text-xs">
                      {r.checkIn} → {r.checkOut}
                    </td>
                    <td className="py-3 px-5 text-right font-mono-tabular">
                      {formatUsd(r.grandTotal)}
                    </td>
                    <td className="py-3 px-5">
                      <StatusLabel status={r.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-xl font-semibold">Activity Log</h3>
            <Activity className="w-4 h-4 text-[#C6A66B]" />
          </div>
          <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
            {activityLogs.slice(0, 10).map((log) => (
              <div
                key={log.id}
                className="pb-3 border-b border-[#101B2D]/10 dark:border-white/10 last:border-b-0 text-xs"
              >
                <p className="font-medium text-[#101B2D] dark:text-[#F4F1EA]">{log.summary}</p>
                <p className="text-[#5C6470] dark:text-[#A0A6B1] mt-0.5">
                  {log.actorName} · {format(new Date(log.createdAt), 'MMM dd, HH:mm')}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
