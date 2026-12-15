import React, { useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  Ban,
  Calendar,
  Download,
  Eye,
  FileText,
  LogOut,
  MessageSquarePlus,
  Moon,
  Printer,
  ShieldCheck,
  Star,
  Sun,
  User,
} from 'lucide-react';
import { PrintModal } from '../components/print/PrintModal';
import { PublicLayout } from '../components/PublicLayout';
import { StatusLabel } from '../components/StatusLabel';
import { useAuth } from '../context/AuthContext';
import { useHotelData } from '../context/HotelDataContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { formatUsd } from '../lib/bookingEngine';
import { downloadA4InvoicePdf } from '../lib/pdfGenerator';
import { Invoice, Reservation } from '../types/hotel';

type GuestTab = 'current' | 'history' | 'invoices' | 'profile';

export const GuestDashboardPage: React.FC = () => {
  const { user, authReady, authMode, isStaff, updateCurrentProfile, logout } = useAuth();
  const {
    reservations,
    invoices,
    invoiceItems,
    payments,
    guests,
    settings,
    updateReservationStatus,
    updateGuestProfile,
    submitReview,
  } = useHotelData();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<GuestTab>('current');
  const [selectedReservation, setSelectedReservation] = useState<Reservation | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Reservation | null>(null);
  const [printRequest, setPrintRequest] = useState<{
    invoice: Invoice;
    format: 'a4' | 'thermal';
  } | null>(null);

  const [profileName, setProfileName] = useState(user?.displayName || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');

  const [reviewRoom, setReviewRoom] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewModalOpen, setReviewModalOpen] = useState(false);

  const myReservations = useMemo(() => {
    if (!user) return [];
    const userEmail = user.email.toLowerCase();
    return reservations.filter(
      (r) => r.userId === user.id || r.guestEmail.toLowerCase() === userEmail
    );
  }, [reservations, user]);

  const currentStays = useMemo(
    () => myReservations.filter((r) => ['pending', 'confirmed', 'checked_in'].includes(r.status)),
    [myReservations]
  );

  const pastStays = useMemo(
    () => myReservations.filter((r) => ['checked_out', 'cancelled', 'no_show'].includes(r.status)),
    [myReservations]
  );

  const myInvoices = useMemo(() => {
    if (!user) return [];
    const userEmail = user.email.toLowerCase();
    const resIds = new Set(myReservations.map((r) => r.id));
    return invoices.filter(
      (inv) =>
        inv.userId === user.id ||
        inv.guestEmail.toLowerCase() === userEmail ||
        resIds.has(inv.reservationId)
    );
  }, [invoices, myReservations, user]);

  if (!authReady) {
    return (
      <PublicLayout>
        <div className="max-w-[1160px] mx-auto px-6 py-20 text-center text-sm text-[#5C6470]">
          Loading guest portal...
        </div>
      </PublicLayout>
    );
  }

  if (!user) {
    return <Navigate to="/portal/login" replace />;
  }

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    try {
      await updateReservationStatus(cancelTarget.id, 'cancelled', 'Cancelled by guest via portal');
      showToast('Booking Cancelled', `Reservation ${cancelTarget.bookingRef} has been cancelled.`);
      setCancelTarget(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to cancel booking.';
      showToast('Cancellation Error', msg, 'error');
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileName.trim()) {
      showToast('Validation Error', 'Display name cannot be empty.', 'error');
      return;
    }
    try {
      await updateCurrentProfile({ displayName: profileName.trim(), phone: profilePhone.trim() });
      const matchingGuest = guests.find(
        (g) => g.userId === user.id || g.email.toLowerCase() === user.email.toLowerCase()
      );
      if (matchingGuest) {
        const parts = profileName.trim().split(' ');
        await updateGuestProfile(matchingGuest.id, {
          firstName: parts[0] || matchingGuest.firstName,
          lastName: parts.slice(1).join(' ') || matchingGuest.lastName,
          phone: profilePhone.trim(),
        });
      }
      showToast('Profile Saved', 'Your guest profile details have been updated.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update profile.';
      showToast('Error', msg, 'error');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) {
      showToast('Missing Review', 'Please share a brief note about your stay.', 'error');
      return;
    }
    await submitReview({
      guestName: user.displayName,
      guestLocation: 'Verified Guest',
      roomTitle: reviewRoom || myReservations[0]?.roomTitle || 'Oceanfront Suite',
      rating: reviewRating,
      comment: reviewComment.trim(),
      stayDate: new Date().toISOString().slice(0, 7),
    });
    setReviewModalOpen(false);
    setReviewComment('');
    showToast('Review Submitted', 'Thank you! Your review has been published.');
  };

  const renderReservationRow = (res: Reservation) => {
    const inv = invoices.find((i) => i.id === res.invoiceId);
    const canCancel = res.status === 'pending' || res.status === 'confirmed';

    return (
      <div
        key={res.id}
        className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
      >
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono-tabular text-xs font-semibold text-[#9A7B3E] dark:text-[#C6A66B]">
              {res.bookingRef}
            </span>
            <span className="text-[#8B9099]" aria-hidden="true">
              ·
            </span>
            <StatusLabel status={res.status} />
            {inv && (
              <>
                <span className="text-[#8B9099]" aria-hidden="true">
                  ·
                </span>
                <StatusLabel status={inv.paymentStatus} />
              </>
            )}
          </div>
          <h3 className="font-display text-2xl font-semibold">
            {res.roomTitle} · Room {res.roomNumber}
          </h3>
          <p className="text-sm text-[#5C6470] dark:text-[#A0A6B1]">
            <span className="font-mono-tabular">{res.checkIn}</span> to{' '}
            <span className="font-mono-tabular">{res.checkOut}</span> · {res.nights} Nights ·{' '}
            {res.adults} Adults{res.children > 0 ? `, ${res.children} Children` : ''}
          </p>
          <p className="text-sm font-medium">
            Total: <span className="font-mono-tabular">{formatUsd(res.grandTotal)}</span>
            {inv && inv.balanceDue > 0 && (
              <span className="text-xs text-amber-700 dark:text-amber-400 ml-3">
                (Balance Due: {formatUsd(inv.balanceDue)})
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setSelectedReservation(res)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#101B2D]/15 dark:border-white/15 text-xs font-medium hover:border-[#C6A66B]"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Details</span>
          </button>

          {inv && (
            <>
              <button
                type="button"
                onClick={() => setPrintRequest({ invoice: inv, format: 'a4' })}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#101B2D]/15 dark:border-white/15 text-xs font-medium hover:border-[#C6A66B]"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print A4</span>
              </button>
              <button
                type="button"
                onClick={() => setPrintRequest({ invoice: inv, format: 'thermal' })}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#101B2D]/15 dark:border-white/15 text-xs font-medium hover:border-[#C6A66B]"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>80mm Receipt</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadA4InvoicePdf(
                    inv,
                    invoiceItems.filter((it) => it.invoiceId === inv.id),
                    payments.filter((p) => p.invoiceId === inv.id),
                    settings
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" />
                <span>PDF</span>
              </button>
            </>
          )}

          {canCancel && (
            <button
              type="button"
              onClick={() => setCancelTarget(res)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-600/30 text-red-700 dark:text-red-400 text-xs font-medium hover:bg-red-500/10"
            >
              <Ban className="w-3.5 h-3.5" />
              <span>Cancel</span>
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <PublicLayout>
      <section className="max-w-[1240px] mx-auto px-6 py-12">
        {/* Header Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-8 border-b border-[#101B2D]/10 dark:border-white/10">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#9A7B3E] dark:text-[#C6A66B] font-semibold">
              Guest Portal · {user.email}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold mt-1">
              Welcome, {user.displayName}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isStaff && (
              <Link
                to="/admin"
                className="px-4 py-2 rounded-lg bg-[#C6A66B] text-[#101B2D] text-xs font-semibold uppercase tracking-wider"
              >
                Switch to Staff Admin
              </Link>
            )}
            <button
              type="button"
              onClick={() => setReviewModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#101B2D]/15 dark:border-white/15 text-xs font-medium hover:border-[#C6A66B]"
            >
              <MessageSquarePlus className="w-3.5 h-3.5 text-[#C6A66B]" />
              <span>Share Review</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#101B2D]/15 dark:border-white/15 text-xs font-medium"
            >
              {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
              <span>{theme === 'light' ? 'Dark' : 'Light'}</span>
            </button>
            <button
              type="button"
              onClick={() => logout()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#101B2D]/15 dark:border-white/15 text-xs font-medium hover:border-red-500/40"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {authMode === 'demo' && (
          <div className="mt-6 p-4 rounded-xl bg-white dark:bg-[#171A21] border border-[#C6A66B]/40 flex items-center gap-3 text-xs text-[#5C6470] dark:text-[#A0A6B1]">
            <ShieldCheck className="w-4 h-4 text-[#C6A66B] shrink-0" />
            <span>
              <strong>Local Demonstration Mode:</strong> Reservations and invoices shown here are persisted locally in browser localStorage and are scoped to your active guest session.
            </span>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="mt-8 flex flex-wrap gap-2 border-b border-[#101B2D]/10 dark:border-white/10 pb-4">
          {[
            { id: 'current', label: `Current Reservations (${currentStays.length})`, Icon: Calendar },
            { id: 'history', label: `Booking History (${pastStays.length})`, Icon: FileText },
            { id: 'invoices', label: `Invoices & Payments (${myInvoices.length})`, Icon: Printer },
            { id: 'profile', label: 'My Profile', Icon: User },
          ].map((tab) => {
            const { Icon } = tab;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as GuestTab)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-colors ${
                  active
                    ? 'bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D]'
                    : 'bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 text-[#5C6470] dark:text-[#A0A6B1]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Panels */}
        <div className="mt-8">
          {activeTab === 'current' && (
            <div className="space-y-4">
              {currentStays.length === 0 ? (
                <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-10 text-center">
                  <p className="font-display text-2xl font-semibold mb-2">No Active Stays</p>
                  <p className="text-sm text-[#5C6470] dark:text-[#A0A6B1] mb-6">
                    Ready for your next coastal retreat in Big Sur? Explore our suites to book a stay.
                  </p>
                  <Link
                    to="/rooms"
                    className="inline-block px-6 py-3 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider"
                  >
                    Browse Suites
                  </Link>
                </div>
              ) : (
                currentStays.map(renderReservationRow)
              )}
            </div>
          )}

          {activeTab === 'history' && (
            <div className="space-y-4">
              {pastStays.length === 0 ? (
                <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-10 text-center text-sm text-[#5C6470] dark:text-[#A0A6B1]">
                  No past or cancelled stays recorded on this account yet.
                </div>
              ) : (
                pastStays.map(renderReservationRow)
              )}
            </div>
          )}

          {activeTab === 'invoices' && (
            <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#101B2D]/10 dark:border-white/10 text-xs uppercase tracking-wider text-[#5C6470] dark:text-[#A0A6B1]">
                  <tr>
                    <th className="py-3.5 px-5">Invoice #</th>
                    <th className="py-3.5 px-5">Booking Ref</th>
                    <th className="py-3.5 px-5">Room</th>
                    <th className="py-3.5 px-5 text-right">Total (USD)</th>
                    <th className="py-3.5 px-5 text-right">Paid</th>
                    <th className="py-3.5 px-5 text-right">Balance</th>
                    <th className="py-3.5 px-5">Status</th>
                    <th className="py-3.5 px-5 text-right">Documents</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#101B2D]/10 dark:divide-white/10">
                  {myInvoices.map((inv) => (
                    <tr key={inv.id}>
                      <td className="py-4 px-5 font-mono-tabular font-medium">{inv.invoiceNumber}</td>
                      <td className="py-4 px-5 font-mono-tabular text-xs">{inv.bookingRef}</td>
                      <td className="py-4 px-5">
                        Rm {inv.roomNumber} · {inv.roomCategory}
                      </td>
                      <td className="py-4 px-5 text-right font-mono-tabular font-medium">
                        {formatUsd(inv.grandTotal)}
                      </td>
                      <td className="py-4 px-5 text-right font-mono-tabular text-emerald-700 dark:text-emerald-400">
                        {formatUsd(inv.amountPaid)}
                      </td>
                      <td className="py-4 px-5 text-right font-mono-tabular">
                        {formatUsd(inv.balanceDue)}
                      </td>
                      <td className="py-4 px-5">
                        <StatusLabel status={inv.paymentStatus} />
                      </td>
                      <td className="py-4 px-5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setPrintRequest({ invoice: inv, format: 'a4' })}
                            className="px-2.5 py-1.5 rounded border border-[#101B2D]/15 dark:border-white/15 text-xs hover:border-[#C6A66B]"
                          >
                            A4
                          </button>
                          <button
                            type="button"
                            onClick={() => setPrintRequest({ invoice: inv, format: 'thermal' })}
                            className="px-2.5 py-1.5 rounded border border-[#101B2D]/15 dark:border-white/15 text-xs hover:border-[#C6A66B]"
                          >
                            80mm
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              downloadA4InvoicePdf(
                                inv,
                                invoiceItems.filter((it) => it.invoiceId === inv.id),
                                payments.filter((p) => p.invoiceId === inv.id),
                                settings
                              )
                            }
                            className="px-2.5 py-1.5 rounded bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold"
                          >
                            PDF
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {myInvoices.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-[#5C6470] dark:text-[#A0A6B1]">
                        No invoices associated with this account yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="max-w-xl rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6 sm:p-8">
              <h2 className="font-display text-2xl font-semibold mb-4">Guest Profile Preferences</h2>
              <form onSubmit={handleProfileSave} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={user.email}
                    disabled
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#EDE7DC] dark:bg-[#101B2D]/60 border border-[#101B2D]/10 dark:border-white/10 text-sm opacity-75"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={profilePhone}
                    onChange={(e) => setProfilePhone(e.target.value)}
                    placeholder="+1 (415) 555-0142"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider"
                >
                  Save Profile Changes
                </button>
              </form>
            </div>
          )}
        </div>
      </section>

      {/* Reservation Details Modal */}
      {selectedReservation && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedReservation(null)}
        >
          <div
            className="max-w-lg w-full rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono-tabular text-xs font-semibold text-[#9A7B3E] dark:text-[#C6A66B]">
                  {selectedReservation.bookingRef}
                </p>
                <h3 className="font-display text-2xl font-semibold mt-0.5">
                  {selectedReservation.roomTitle}
                </h3>
              </div>
              <StatusLabel status={selectedReservation.status} />
            </div>
            <div className="space-y-2 text-sm border-y border-[#101B2D]/10 dark:border-white/10 py-4">
              <div className="flex justify-between">
                <span className="text-[#5C6470]">Room Number</span>
                <span className="font-medium">{selectedReservation.roomNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5C6470]">Check-In</span>
                <span className="font-mono-tabular">{selectedReservation.checkIn}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5C6470]">Check-Out</span>
                <span className="font-mono-tabular">{selectedReservation.checkOut}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5C6470]">Occupancy</span>
                <span>
                  {selectedReservation.adults} Adults, {selectedReservation.children} Children
                </span>
              </div>
              {selectedReservation.specialRequests && (
                <div className="pt-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#5C6470]">
                    Special Requests
                  </p>
                  <p className="text-sm mt-1">{selectedReservation.specialRequests}</p>
                </div>
              )}
              <div className="flex justify-between pt-2 font-semibold">
                <span>Grand Total (USD)</span>
                <span className="font-mono-tabular">{formatUsd(selectedReservation.grandTotal)}</span>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedReservation(null)}
                className="px-4 py-2 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6 space-y-4">
            <h3 className="font-display text-2xl font-semibold">Cancel Reservation?</h3>
            <p className="text-sm text-[#5C6470] dark:text-[#A0A6B1]">
              Are you sure you want to cancel booking{' '}
              <strong className="text-[#101B2D] dark:text-white">{cancelTarget.bookingRef}</strong> for{' '}
              {cancelTarget.roomTitle} ({cancelTarget.checkIn} to {cancelTarget.checkOut})? This immediately releases the dates back to room inventory.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="px-4 py-2 rounded-lg border border-[#101B2D]/15 dark:border-white/15 text-xs font-medium"
              >
                Keep Reservation
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold uppercase tracking-wider"
              >
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Submit Stay Review Modal */}
      {reviewModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setReviewModalOpen(false)}
        >
          <div
            className="max-w-md w-full rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-2xl font-semibold">Share Your Stay Experience</h3>
            <form onSubmit={handleReviewSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                  Room or Suite
                </label>
                <input
                  type="text"
                  value={reviewRoom}
                  onChange={(e) => setReviewRoom(e.target.value)}
                  placeholder={myReservations[0]?.roomTitle || 'Grand Luxury Suite'}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                  Rating
                </label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className="p-1.5"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          star <= reviewRating
                            ? 'text-[#C6A66B] fill-[#C6A66B]'
                            : 'text-[#8B9099]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                  Your Review
                </label>
                <textarea
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Tell future guests about your stay..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReviewModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#101B2D]/15 dark:border-white/15 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider"
                >
                  Publish Review
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {printRequest && (
        <PrintModal
          invoice={printRequest.invoice}
          items={invoiceItems.filter((it) => it.invoiceId === printRequest.invoice.id)}
          payments={payments.filter((p) => p.invoiceId === printRequest.invoice.id)}
          settings={settings}
          initialFormat={printRequest.format}
          onClose={() => setPrintRequest(null)}
        />
      )}
    </PublicLayout>
  );
};
