import React, { useMemo, useState } from 'react';
import { addDays, format } from 'date-fns';
import {
  CalendarDays,
  CreditCard,
  Edit3,
  List,
  Plus,
  Printer,
  Search,
  X,
} from 'lucide-react';
import { StatusLabel } from '../StatusLabel';
import { useHotelData } from '../../context/HotelDataContext';
import { useToast } from '../../context/ToastContext';
import { formatUsd } from '../../lib/bookingEngine';
import { Invoice, Reservation, ReservationStatus } from '../../types/hotel';

interface AdminReservationsSectionProps {
  onOpenPrint: (invoice: Invoice, formatMode: 'a4' | 'thermal') => void;
  onJumpToPayment: (invoiceId: string) => void;
}

export const AdminReservationsSection: React.FC<AdminReservationsSectionProps> = ({
  onOpenPrint,
  onJumpToPayment,
}) => {
  const {
    reservations,
    rooms,
    invoices,
    createReservation,
    updateReservationStatus,
    updateReservationDetails,
  } = useHotelData();
  const { showToast } = useToast();

  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [dateFromFilter, setDateFromFilter] = useState('');

  const [walkInOpen, setWalkInOpen] = useState(false);
  const [selectedRes, setSelectedRes] = useState<Reservation | null>(null);
  const [editForm, setEditForm] = useState({
    checkIn: '',
    checkOut: '',
    adults: 2,
    children: 0,
    specialRequests: '',
    internalNotes: '',
  });

  const [walkInForm, setWalkInForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    roomId: rooms[0]?.id || '',
    checkIn: format(new Date(), 'yyyy-MM-dd'),
    checkOut: format(addDays(new Date(), 2), 'yyyy-MM-dd'),
    adults: 2,
    children: 0,
    source: 'walk_in' as 'walk_in' | 'phone' | 'concierge',
    initialStatus: 'checked_in' as ReservationStatus,
    specialRequests: '',
  });

  const filteredReservations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reservations.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (dateFromFilter && r.checkOut < dateFromFilter) return false;
      if (q) {
        const hay = `${r.bookingRef} ${r.guestName} ${r.guestEmail} ${r.roomNumber} ${r.roomTitle}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [dateFromFilter, reservations, searchQuery, statusFilter]);

  const calendarDays = useMemo(() => {
    const start = dateFromFilter ? new Date(`${dateFromFilter}T00:00:00`) : new Date();
    return Array.from({ length: 10 }, (_, idx) => {
      const d = addDays(start, idx);
      return {
        iso: format(d, 'yyyy-MM-dd'),
        label: format(d, 'MMM dd'),
        weekday: format(d, 'EEE'),
      };
    });
  }, [dateFromFilter]);

  const handleOpenDetails = (res: Reservation) => {
    setSelectedRes(res);
    setEditForm({
      checkIn: res.checkIn,
      checkOut: res.checkOut,
      adults: res.adults,
      children: res.children,
      specialRequests: res.specialRequests || '',
      internalNotes: res.internalNotes || '',
    });
  };

  const handleStatusChange = async (resId: string, nextStatus: ReservationStatus) => {
    try {
      await updateReservationStatus(resId, nextStatus);
      showToast('Status Updated', `Reservation marked as ${nextStatus.replace('_', ' ')}.`);
      if (selectedRes?.id === resId) {
        setSelectedRes((prev) => (prev ? { ...prev, status: nextStatus } : null));
      }
    } catch (err) {
      showToast('Error', err instanceof Error ? err.message : 'Status update failed.', 'error');
    }
  };

  const handleSaveEdits = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRes) return;
    try {
      await updateReservationDetails(selectedRes.id, editForm);
      showToast('Reservation Updated', `${selectedRes.bookingRef} details saved.`);
      setSelectedRes(null);
    } catch (err) {
      showToast('Update Error', err instanceof Error ? err.message : 'Failed to save changes.', 'error');
    }
  };

  const handleCreateWalkIn = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { reservation } = await createReservation({
        firstName: walkInForm.firstName,
        lastName: walkInForm.lastName,
        email: walkInForm.email,
        phone: walkInForm.phone,
        roomId: walkInForm.roomId,
        checkIn: walkInForm.checkIn,
        checkOut: walkInForm.checkOut,
        adults: Number(walkInForm.adults),
        children: Number(walkInForm.children),
        source: walkInForm.source,
        initialStatus: walkInForm.initialStatus,
        specialRequests: walkInForm.specialRequests,
      });
      showToast('Reservation Created', `${reservation.bookingRef} created for ${reservation.guestName}.`);
      setWalkInOpen(false);
    } catch (err) {
      showToast('Booking Error', err instanceof Error ? err.message : 'Unable to create booking.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Action & Filter Toolbar */}
      <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[210px] max-w-xs">
            <Search className="w-4 h-4 text-[#8B9099] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search booking ref, guest, room..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="checked_in">Checked In</option>
            <option value="checked_out">Checked Out</option>
            <option value="cancelled">Cancelled</option>
            <option value="no_show">No Show</option>
          </select>

          <input
            type="date"
            value={dateFromFilter}
            onChange={(e) => setDateFromFilter(e.target.value)}
            aria-label="Filter from date"
            className="px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center rounded-lg border border-[#101B2D]/15 dark:border-white/15 p-0.5 bg-[#F8F5EF] dark:bg-[#101B2D]">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium ${
                viewMode === 'list'
                  ? 'bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D]'
                  : 'text-[#5C6470] dark:text-[#A0A6B1]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>List</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium ${
                viewMode === 'calendar'
                  ? 'bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D]'
                  : 'text-[#5C6470] dark:text-[#A0A6B1]'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>Room Calendar</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setWalkInOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Walk-In / Phone Booking</span>
          </button>
        </div>
      </div>

      {/* View Mode: List vs Room Availability Calendar */}
      {viewMode === 'list' ? (
        <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#101B2D]/10 dark:border-white/10 text-xs uppercase tracking-wider text-[#5C6470] dark:text-[#A0A6B1]">
              <tr>
                <th className="py-3.5 px-4">Ref</th>
                <th className="py-3.5 px-4">Guest</th>
                <th className="py-3.5 px-4">Room</th>
                <th className="py-3.5 px-4">Stay Dates</th>
                <th className="py-3.5 px-4 text-right">Total</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Payment</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#101B2D]/10 dark:divide-white/10">
              {filteredReservations.map((r) => {
                const inv = invoices.find((i) => i.id === r.invoiceId);
                return (
                  <tr key={r.id}>
                    <td className="py-3.5 px-4 font-mono-tabular text-xs font-semibold">
                      {r.bookingRef}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium">{r.guestName}</p>
                      <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1]">{r.guestPhone}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium">Rm {r.roomNumber}</p>
                      <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1]">{r.categoryName}</p>
                    </td>
                    <td className="py-3.5 px-4 font-mono-tabular text-xs">
                      {r.checkIn} → {r.checkOut} ({r.nights}n)
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-tabular font-medium">
                      {formatUsd(r.grandTotal)}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusLabel status={r.status} />
                    </td>
                    <td className="py-3.5 px-4">
                      {inv ? <StatusLabel status={inv.paymentStatus} /> : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {r.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(r.id, 'confirmed')}
                            className="px-2 py-1 rounded bg-emerald-600/15 text-emerald-700 dark:text-emerald-400 text-xs font-medium"
                          >
                            Confirm
                          </button>
                        )}
                        {r.status === 'confirmed' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(r.id, 'checked_in')}
                            className="px-2 py-1 rounded bg-[#C6A66B]/20 text-[#9A7B3E] dark:text-[#C6A66B] text-xs font-medium"
                          >
                            Check In
                          </button>
                        )}
                        {r.status === 'checked_in' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(r.id, 'checked_out')}
                            className="px-2 py-1 rounded bg-[#101B2D] dark:bg-white/15 text-white text-xs font-medium"
                          >
                            Check Out
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleOpenDetails(r)}
                          className="p-1.5 rounded border border-[#101B2D]/15 dark:border-white/15 hover:border-[#C6A66B]"
                          title="Edit & Folio Details"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {inv && (
                          <button
                            type="button"
                            onClick={() => onOpenPrint(inv, 'a4')}
                            className="p-1.5 rounded border border-[#101B2D]/15 dark:border-white/15 hover:border-[#C6A66B]"
                            title="Print Invoice"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredReservations.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-[#5C6470] dark:text-[#A0A6B1]">
                    No reservations match your active filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        /* 10-Day Room Availability Matrix */
        <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 overflow-x-auto p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-xl font-semibold">
              10-Day Room Availability Calendar
            </h3>
            <div className="flex items-center gap-4 text-xs text-[#5C6470] dark:text-[#A0A6B1]">
              <span>■ Gold: Checked In</span>
              <span>■ Navy: Confirmed</span>
              <span>■ Clear: Available</span>
            </div>
          </div>
          <table className="w-full text-xs border-collapse min-w-[780px]">
            <thead>
              <tr>
                <th className="text-left py-2 px-3 border-b border-[#101B2D]/10 dark:border-white/10 w-44">
                  Suite / Room
                </th>
                {calendarDays.map((d) => (
                  <th
                    key={d.iso}
                    className="py-2 px-2 text-center border-b border-[#101B2D]/10 dark:border-white/10 font-mono-tabular"
                  >
                    <div>{d.weekday}</div>
                    <div className="text-[11px] text-[#5C6470]">{d.label}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rooms.map((rm) => (
                <tr key={rm.id} className="border-b border-[#101B2D]/5 dark:border-white/5">
                  <td className="py-2.5 px-3 font-medium">
                    Rm {rm.roomNumber} · {rm.title.split(' ').slice(0, 2).join(' ')}
                  </td>
                  {calendarDays.map((d) => {
                    const match = reservations.find(
                      (res) =>
                        res.roomId === rm.id &&
                        !['cancelled', 'checked_out', 'no_show'].includes(res.status) &&
                        d.iso >= res.checkIn &&
                        d.iso < res.checkOut
                    );
                    if (rm.status === 'maintenance') {
                      return (
                        <td key={d.iso} className="p-1 text-center">
                          <div className="py-1.5 rounded bg-red-500/15 text-red-700 dark:text-red-400">
                            Maint
                          </div>
                        </td>
                      );
                    }
                    if (!match) {
                      return (
                        <td key={d.iso} className="p-1 text-center">
                          <div className="py-1.5 rounded bg-[#F8F5EF] dark:bg-[#101B2D] text-[#8B9099]">
                            Open
                          </div>
                        </td>
                      );
                    }
                    return (
                      <td key={d.iso} className="p-1 text-center">
                        <button
                          type="button"
                          onClick={() => handleOpenDetails(match)}
                          title={`${match.bookingRef} — ${match.guestName}`}
                          className={`w-full py-1.5 px-1 rounded truncate font-medium ${
                            match.status === 'checked_in'
                              ? 'bg-[#C6A66B] text-[#101B2D]'
                              : 'bg-[#101B2D] text-white dark:bg-white/20'
                          }`}
                        >
                          {match.guestName.split(' ')[0]}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Walk-In Reservation Modal */}
      {walkInOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setWalkInOpen(false)}
        >
          <div
            className="max-w-xl w-full rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-[#101B2D]/10 dark:border-white/10">
              <h3 className="font-display text-2xl font-semibold">Create Walk-In / Phone Reservation</h3>
              <button type="button" onClick={() => setWalkInOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateWalkIn} className="space-y-4 mt-5">
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="First Name"
                  value={walkInForm.firstName}
                  onChange={(e) => setWalkInForm({ ...walkInForm, firstName: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Last Name"
                  value={walkInForm.lastName}
                  onChange={(e) => setWalkInForm({ ...walkInForm, lastName: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="email"
                  required
                  placeholder="Guest Email"
                  value={walkInForm.email}
                  onChange={(e) => setWalkInForm({ ...walkInForm, email: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                />
                <input
                  type="tel"
                  required
                  placeholder="Phone Number"
                  value={walkInForm.phone}
                  onChange={(e) => setWalkInForm({ ...walkInForm, phone: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                />
              </div>
              <select
                value={walkInForm.roomId}
                onChange={(e) => setWalkInForm({ ...walkInForm, roomId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
              >
                {rooms.map((rm) => (
                  <option key={rm.id} value={rm.id}>
                    Rm {rm.roomNumber} — {rm.title} ({formatUsd(rm.pricePerNight)}/night)
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs mb-1">Check-In</label>
                  <input
                    type="date"
                    value={walkInForm.checkIn}
                    onChange={(e) => setWalkInForm({ ...walkInForm, checkIn: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs mb-1">Check-Out</label>
                  <input
                    type="date"
                    value={walkInForm.checkOut}
                    onChange={(e) => setWalkInForm({ ...walkInForm, checkOut: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={walkInForm.source}
                  onChange={(e) =>
                    setWalkInForm({
                      ...walkInForm,
                      source: e.target.value as 'walk_in' | 'phone' | 'concierge',
                    })
                  }
                  className="px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                >
                  <option value="walk_in">Walk-In</option>
                  <option value="phone">Phone Desk</option>
                  <option value="concierge">Concierge</option>
                </select>
                <select
                  value={walkInForm.initialStatus}
                  onChange={(e) =>
                    setWalkInForm({
                      ...walkInForm,
                      initialStatus: e.target.value as ReservationStatus,
                    })
                  }
                  className="px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                >
                  <option value="checked_in">Check In Immediately</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="pending">Pending</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setWalkInOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#101B2D]/15 dark:border-white/15 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider"
                >
                  Create Reservation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Details & Edit Reservation Modal */}
      {selectedRes && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedRes(null)}
        >
          <div
            className="max-w-xl w-full rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6 max-h-[90vh] overflow-y-auto space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-[#101B2D]/10 dark:border-white/10 pb-4">
              <div>
                <p className="font-mono-tabular text-xs font-semibold text-[#9A7B3E] dark:text-[#C6A66B]">
                  {selectedRes.bookingRef} · {selectedRes.guestName}
                </p>
                <h3 className="font-display text-2xl font-semibold">
                  Rm {selectedRes.roomNumber} — {selectedRes.roomTitle}
                </h3>
              </div>
              <StatusLabel status={selectedRes.status} />
            </div>

            {/* Quick Status Buttons */}
            <div className="flex flex-wrap gap-2">
              {(
                ['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled', 'no_show'] as ReservationStatus[]
              ).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => handleStatusChange(selectedRes.id, st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                    selectedRes.status === st
                      ? 'bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] border-transparent'
                      : 'border-[#101B2D]/15 dark:border-white/15'
                  }`}
                >
                  {st.replace('_', ' ')}
                </button>
              ))}
            </div>

            <form onSubmit={handleSaveEdits} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Check-In</label>
                  <input
                    type="date"
                    value={editForm.checkIn}
                    onChange={(e) => setEditForm({ ...editForm, checkIn: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Check-Out</label>
                  <input
                    type="date"
                    value={editForm.checkOut}
                    onChange={(e) => setEditForm({ ...editForm, checkOut: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Guest Special Requests</label>
                <input
                  type="text"
                  value={editForm.specialRequests}
                  onChange={(e) => setEditForm({ ...editForm, specialRequests: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Internal Staff Notes</label>
                <textarea
                  rows={2}
                  value={editForm.internalNotes}
                  onChange={(e) => setEditForm({ ...editForm, internalNotes: e.target.value })}
                  placeholder="VIP arrival notes, airport car details..."
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#101B2D]/10 dark:border-white/10">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRes(null);
                      onJumpToPayment(selectedRes.invoiceId);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#101B2D]/20 dark:border-white/20 text-xs font-medium"
                  >
                    <CreditCard className="w-3.5 h-3.5 text-[#C6A66B]" />
                    <span>Record Payment</span>
                  </button>
                  {invoices.find((i) => i.id === selectedRes.invoiceId) && (
                    <button
                      type="button"
                      onClick={() => {
                        const inv = invoices.find((i) => i.id === selectedRes.invoiceId);
                        if (inv) onOpenPrint(inv, 'a4');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#101B2D]/20 dark:border-white/20 text-xs font-medium"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Invoice</span>
                    </button>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedRes(null)}
                    className="px-4 py-2 rounded-lg border border-[#101B2D]/15 dark:border-white/15 text-xs"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider"
                  >
                    Save Updates
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
