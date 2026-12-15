import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { addDays, format } from 'date-fns';
import { useForm } from 'react-hook-form';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  Printer,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import { HotelImage } from '../components/HotelImage';
import { PrintModal } from '../components/print/PrintModal';
import { PublicLayout } from '../components/PublicLayout';
import { StatusLabel } from '../components/StatusLabel';
import { useAuth } from '../context/AuthContext';
import { useHotelData } from '../context/HotelDataContext';
import { useToast } from '../context/ToastContext';
import {
  calculateBookingPricing,
  calculateNights,
  formatUsd,
  isRoomAvailableForDates,
  suggestAlternativeDates,
  validateCouponCode,
  validateStayDates,
} from '../lib/bookingEngine';
import { downloadA4InvoicePdf, downloadThermalReceiptPdf } from '../lib/pdfGenerator';
import { Invoice, PaymentMethod, Reservation } from '../types/hotel';

interface BookingFormValues {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  roomId: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  specialRequests: string;
  paymentChoice: 'folio' | 'simulate_paid';
  paymentMethod: PaymentMethod;
}

export const BookingPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { user, authMode } = useAuth();
  const {
    rooms,
    categories,
    availabilityBlocks,
    reservations,
    coupons,
    settings,
    invoiceItems,
    payments,
    createReservation,
  } = useHotelData();
  const { showToast } = useToast();

  const initialRoomId = searchParams.get('roomId') || rooms[0]?.id || '';
  const initialCheckIn = searchParams.get('checkIn') || format(addDays(new Date(), 1), 'yyyy-MM-dd');
  const initialCheckOut = searchParams.get('checkOut') || format(addDays(new Date(), 4), 'yyyy-MM-dd');
  const initialAdults = Math.max(1, Number(searchParams.get('adults') || 2));
  const initialChildren = Math.max(0, Number(searchParams.get('children') || 0));
  const initialCoupon = searchParams.get('coupon') || '';

  const [couponInput, setCouponInput] = useState(initialCoupon);
  const [appliedCouponCode, setAppliedCouponCode] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [confirmedResult, setConfirmedResult] = useState<{
    reservation: Reservation;
    invoice: Invoice;
  } | null>(null);
  const [printFormat, setPrintFormat] = useState<'a4' | 'thermal' | null>(null);

  const nameParts = (user?.displayName || '').trim().split(' ');
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<BookingFormValues>({
    defaultValues: {
      firstName: nameParts[0] || '',
      lastName: nameParts.slice(1).join(' ') || '',
      email: user?.email || '',
      phone: user?.phone || '',
      address: '',
      roomId: initialRoomId,
      checkIn: initialCheckIn,
      checkOut: initialCheckOut,
      adults: initialAdults,
      children: initialChildren,
      specialRequests: '',
      paymentChoice: 'folio',
      paymentMethod: 'online',
    },
  });

  const watchedRoomId = watch('roomId');
  const watchedCheckIn = watch('checkIn');
  const watchedCheckOut = watch('checkOut');
  const watchedAdults = Number(watch('adults') || 1);
  const watchedChildren = Number(watch('children') || 0);
  const watchedPaymentChoice = watch('paymentChoice');

  const selectedRoom = useMemo(
    () => rooms.find((r) => r.id === watchedRoomId) || rooms[0],
    [rooms, watchedRoomId]
  );

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === selectedRoom?.categoryId),
    [categories, selectedRoom]
  );

  const dateValidationError = useMemo(
    () => validateStayDates(watchedCheckIn, watchedCheckOut),
    [watchedCheckIn, watchedCheckOut]
  );

  const nights = useMemo(
    () => (dateValidationError ? 0 : calculateNights(watchedCheckIn, watchedCheckOut)),
    [dateValidationError, watchedCheckIn, watchedCheckOut]
  );

  const roomAvailable = useMemo(() => {
    if (!selectedRoom || dateValidationError) return false;
    return isRoomAvailableForDates(
      selectedRoom,
      watchedCheckIn,
      watchedCheckOut,
      availabilityBlocks,
      reservations
    );
  }, [availabilityBlocks, dateValidationError, reservations, selectedRoom, watchedCheckIn, watchedCheckOut]);

  const alternativeDates = useMemo(() => {
    if (!selectedRoom || roomAvailable || dateValidationError) return null;
    return suggestAlternativeDates(
      selectedRoom,
      watchedCheckIn,
      Math.max(1, nights),
      availabilityBlocks,
      reservations
    );
  }, [availabilityBlocks, dateValidationError, nights, reservations, roomAvailable, selectedRoom, watchedCheckIn]);

  // Apply coupon automatically if passed via URL query string
  useEffect(() => {
    if (initialCoupon && selectedRoom && nights > 0 && !appliedCouponCode) {
      const subtotal = selectedRoom.pricePerNight * nights;
      const res = validateCouponCode(initialCoupon, subtotal, coupons);
      if (res.valid && res.coupon) {
        setAppliedCouponCode(res.coupon.code);
        setCouponFeedback({ ok: true, text: res.message });
      }
    }
  }, [appliedCouponCode, coupons, initialCoupon, nights, selectedRoom]);

  const activeCouponCheck = useMemo(() => {
    if (!appliedCouponCode || !selectedRoom || nights <= 0) return null;
    const subtotal = selectedRoom.pricePerNight * nights;
    return validateCouponCode(appliedCouponCode, subtotal, coupons);
  }, [appliedCouponCode, coupons, nights, selectedRoom]);

  const pricing = useMemo(() => {
    if (!selectedRoom || nights <= 0) return null;
    const discountAmount = activeCouponCheck?.valid ? activeCouponCheck.discountAmount : 0;
    return calculateBookingPricing({
      pricePerNight: selectedRoom.pricePerNight,
      nights,
      settings,
      discountAmount,
    });
  }, [activeCouponCheck, nights, selectedRoom, settings]);

  const handleApplyCoupon = () => {
    if (!selectedRoom || nights <= 0) {
      setCouponFeedback({ ok: false, text: 'Select valid check-in and check-out dates first.' });
      return;
    }
    const subtotal = selectedRoom.pricePerNight * nights;
    const result = validateCouponCode(couponInput, subtotal, coupons);
    if (result.valid && result.coupon) {
      setAppliedCouponCode(result.coupon.code);
      setCouponFeedback({ ok: true, text: result.message });
      showToast('Offer Applied', result.message);
    } else {
      setAppliedCouponCode('');
      setCouponFeedback({ ok: false, text: result.message });
    }
  };

  const onSubmit = async (values: BookingFormValues) => {
    setBookingError(null);
    if (!selectedRoom) {
      setBookingError('Please select a room or suite.');
      return;
    }
    if (dateValidationError) {
      setBookingError(dateValidationError);
      return;
    }
    if (watchedAdults + watchedChildren > selectedRoom.maxGuests) {
      setBookingError(
        `Room ${selectedRoom.roomNumber} accommodates up to ${selectedRoom.maxGuests} guests total.`
      );
      return;
    }
    if (!roomAvailable) {
      setBookingError(
        `Room ${selectedRoom.roomNumber} is unavailable from ${values.checkIn} to ${values.checkOut}. Please adjust dates or select another available suite.`
      );
      return;
    }

    try {
      const result = await createReservation({
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email,
        phone: values.phone,
        address: values.address,
        roomId: selectedRoom.id,
        checkIn: values.checkIn,
        checkOut: values.checkOut,
        adults: Number(values.adults),
        children: Number(values.children),
        specialRequests: values.specialRequests,
        couponCode: appliedCouponCode || undefined,
        source: 'website',
        initialStatus: 'confirmed',
        simulateInitialPayment: authMode === 'demo' && values.paymentChoice === 'simulate_paid',
        paymentMethod: values.paymentMethod,
      });

      setConfirmedResult(result);
      showToast('Reservation Confirmed', `Booking Reference ${result.reservation.bookingRef} issued.`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to complete reservation.';
      setBookingError(message);
      showToast('Booking Error', message, 'error');
    }
  };

  if (confirmedResult) {
    const { reservation, invoice } = confirmedResult;
    const relatedItems = invoiceItems.filter((item) => item.invoiceId === invoice.id);
    const relatedPayments = payments.filter((pay) => pay.invoiceId === invoice.id);

    return (
      <PublicLayout>
        <section className="max-w-[1040px] mx-auto px-6 py-16">
          <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-8 sm:p-10">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#101B2D]/10 dark:border-white/10">
              <div className="flex items-start gap-4">
                <CheckCircle2 className="w-8 h-8 text-emerald-700 dark:text-emerald-400 shrink-0 mt-1" />
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-[#9A7B3E] dark:text-[#C6A66B] font-semibold">
                    Reservation Confirmed
                  </p>
                  <h1 className="font-display text-3xl sm:text-4xl font-semibold mt-1">
                    {reservation.bookingRef}
                  </h1>
                  <p className="text-sm text-[#5C6470] dark:text-[#A0A6B1] mt-1">
                    Thank you, {reservation.guestName}. Your coastal stay at {settings.hotelName} is reserved.
                  </p>
                </div>
              </div>
              <div className="flex flex-col sm:items-end gap-1">
                <StatusLabel status={reservation.status} />
                <StatusLabel status={invoice.paymentStatus} />
              </div>
            </div>

            {reservation.isDemo && (
              <div className="mt-6 p-4 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#C6A66B]/40 text-xs text-[#5C6470] dark:text-[#A0A6B1] flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#C6A66B] shrink-0" />
                <span>
                  Local Demonstration Mode: Stored in browser localStorage. No real hotel booking or real payment charge was processed.
                </span>
              </div>
            )}

            {/* Stay & Folio Summary Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-8">
              <div className="space-y-3 text-sm">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#9A7B3E] dark:text-[#C6A66B]">
                  Stay Details
                </h2>
                <div className="flex justify-between py-1.5 border-b border-[#101B2D]/10 dark:border-white/10">
                  <span className="text-[#5C6470] dark:text-[#A0A6B1]">Accommodation</span>
                  <span className="font-medium">
                    {reservation.roomTitle} · Rm {reservation.roomNumber}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#101B2D]/10 dark:border-white/10">
                  <span className="text-[#5C6470] dark:text-[#A0A6B1]">Check-In ({settings.checkInTime})</span>
                  <span className="font-mono-tabular font-medium">{reservation.checkIn}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#101B2D]/10 dark:border-white/10">
                  <span className="text-[#5C6470] dark:text-[#A0A6B1]">Check-Out ({settings.checkOutTime})</span>
                  <span className="font-mono-tabular font-medium">{reservation.checkOut}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#101B2D]/10 dark:border-white/10">
                  <span className="text-[#5C6470] dark:text-[#A0A6B1]">Guests &amp; Duration</span>
                  <span className="font-medium">
                    {reservation.adults} Adults, {reservation.children} Children · {reservation.nights} Nights
                  </span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-[#5C6470] dark:text-[#A0A6B1]">Invoice Reference</span>
                  <span className="font-mono-tabular font-medium">{invoice.invoiceNumber}</span>
                </div>
              </div>

              <div className="space-y-3 text-sm">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#9A7B3E] dark:text-[#C6A66B]">
                  Billing Summary (USD)
                </h2>
                <div className="flex justify-between py-1.5 border-b border-[#101B2D]/10 dark:border-white/10">
                  <span className="text-[#5C6470] dark:text-[#A0A6B1]">Room Subtotal</span>
                  <span className="font-mono-tabular">{formatUsd(invoice.subtotal)}</span>
                </div>
                {invoice.discountAmount > 0 && (
                  <div className="flex justify-between py-1.5 border-b border-[#101B2D]/10 dark:border-white/10 text-emerald-700 dark:text-emerald-400">
                    <span>Promo Discount ({reservation.couponCode})</span>
                    <span className="font-mono-tabular">-{formatUsd(invoice.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between py-1.5 border-b border-[#101B2D]/10 dark:border-white/10">
                  <span className="text-[#5C6470] dark:text-[#A0A6B1]">Occupancy Tax ({invoice.taxRate}%)</span>
                  <span className="font-mono-tabular">{formatUsd(invoice.taxAmount)}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#101B2D]/10 dark:border-white/10">
                  <span className="text-[#5C6470] dark:text-[#A0A6B1]">Resort Amenity Fee</span>
                  <span className="font-mono-tabular">{formatUsd(invoice.resortFee)}</span>
                </div>
                <div className="flex justify-between py-2 text-base font-semibold">
                  <span>Grand Total</span>
                  <span className="font-mono-tabular">{formatUsd(invoice.grandTotal)}</span>
                </div>
                <div className="flex justify-between text-xs text-[#5C6470] dark:text-[#A0A6B1]">
                  <span>Paid: {formatUsd(invoice.amountPaid)}</span>
                  <span>Balance Due: {formatUsd(invoice.balanceDue)}</span>
                </div>
              </div>
            </div>

            {/* Print & PDF Action Bar */}
            <div className="mt-10 pt-6 border-t border-[#101B2D]/10 dark:border-white/10 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setPrintFormat('a4')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider hover:opacity-90 transition-opacity"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print A4 Invoice</span>
              </button>
              <button
                type="button"
                onClick={() => setPrintFormat('thermal')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#101B2D]/20 dark:border-white/20 text-xs font-semibold uppercase tracking-wider hover:border-[#C6A66B] transition-colors"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Print 80mm Receipt</span>
              </button>
              <button
                type="button"
                onClick={() => downloadA4InvoicePdf(invoice, relatedItems, relatedPayments, settings)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#101B2D]/20 dark:border-white/20 text-xs font-medium hover:border-[#C6A66B] transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download PDF Invoice</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadThermalReceiptPdf(invoice, relatedItems, relatedPayments[0] || null, settings)
                }
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#101B2D]/20 dark:border-white/20 text-xs font-medium hover:border-[#C6A66B] transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download 80mm PDF</span>
              </button>
              <Link
                to={user ? '/guest' : '/portal/login'}
                className="ml-auto text-xs font-semibold uppercase tracking-wider text-[#9A7B3E] dark:text-[#C6A66B] hover:underline"
              >
                {user ? 'Open Guest Portal →' : 'Sign In to Manage Booking →'}
              </Link>
            </div>
          </div>

          {printFormat && (
            <PrintModal
              invoice={invoice}
              items={relatedItems}
              payments={relatedPayments}
              settings={settings}
              initialFormat={printFormat}
              onClose={() => setPrintFormat(null)}
            />
          )}
        </section>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <section className="max-w-[1320px] mx-auto px-6 py-14">
        <div className="mb-10">
          <p className="text-xs uppercase tracking-[0.2em] text-[#9A7B3E] dark:text-[#C6A66B] font-semibold mb-2">
            Direct Reservation
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold">
            Reserve Your Coastal Stay
          </h1>
          <p className="mt-3 text-sm text-[#5C6470] dark:text-[#A0A6B1] max-w-2xl">
            Real-time suite availability check with transparent California occupancy tax and nightly resort fee calculation.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Form Column */}
          <div className="lg:col-span-7 space-y-6">
            {bookingError && (
              <div className="p-4 rounded-xl bg-red-500/10 border border-red-600/25 flex items-start gap-3 text-sm text-red-700 dark:text-red-400">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <span>{bookingError}</span>
              </div>
            )}

            {/* Stay & Room Selection */}
            <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6 sm:p-8 space-y-5">
              <h2 className="font-display text-2xl font-semibold">1. Dates &amp; Accommodation</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                    Check-In Date *
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-[#C6A66B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="date"
                      min={format(new Date(), 'yyyy-MM-dd')}
                      {...register('checkIn', { required: true })}
                      className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm focus:outline-none focus:border-[#C6A66B]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                    Check-Out Date *
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-[#C6A66B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="date"
                      min={watchedCheckIn || format(addDays(new Date(), 1), 'yyyy-MM-dd')}
                      {...register('checkOut', { required: true })}
                      className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm focus:outline-none focus:border-[#C6A66B]"
                    />
                  </div>
                </div>
              </div>

              {dateValidationError && (
                <p className="text-xs text-red-600 dark:text-red-400 font-medium">{dateValidationError}</p>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                  Select Room or Suite *
                </label>
                <select
                  {...register('roomId', { required: true })}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm focus:outline-none focus:border-[#C6A66B]"
                >
                  {rooms.map((rm) => {
                    const avail =
                      !dateValidationError &&
                      isRoomAvailableForDates(
                        rm,
                        watchedCheckIn,
                        watchedCheckOut,
                        availabilityBlocks,
                        reservations
                      );
                    return (
                      <option key={rm.id} value={rm.id}>
                        Rm {rm.roomNumber} — {rm.title} ({formatUsd(rm.pricePerNight)}/night · Max {rm.maxGuests} guests)
                        {rm.status === 'maintenance' ? ' [Maintenance]' : avail ? ' [Available]' : ' [Booked]'}
                      </option>
                    );
                  })}
                </select>
              </div>

              {selectedRoom && !dateValidationError && !roomAvailable && (
                <div className="p-4 rounded-lg bg-amber-500/10 border border-amber-600/25 text-xs space-y-2">
                  <p className="font-semibold text-amber-800 dark:text-amber-300">
                    Room {selectedRoom.roomNumber} is unavailable for {watchedCheckIn} to {watchedCheckOut}.
                  </p>
                  {alternativeDates && (
                    <button
                      type="button"
                      onClick={() => {
                        setValue('checkIn', alternativeDates.checkIn);
                        setValue('checkOut', alternativeDates.checkOut);
                      }}
                      className="font-semibold underline text-amber-900 dark:text-amber-200"
                    >
                      Use next open dates for this suite: {alternativeDates.checkIn} to {alternativeDates.checkOut}
                    </button>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                    Adults *
                  </label>
                  <select
                    {...register('adults', { valueAsNumber: true })}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm focus:outline-none focus:border-[#C6A66B]"
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? 'Adult' : 'Adults'}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                    Children
                  </label>
                  <select
                    {...register('children', { valueAsNumber: true })}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm focus:outline-none focus:border-[#C6A66B]"
                  >
                    {[0, 1, 2, 3, 4].map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? 'Child' : 'Children'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {selectedRoom && watchedAdults + watchedChildren > selectedRoom.maxGuests && (
                <p className="text-xs text-red-600 dark:text-red-400">
                  Selected occupancy ({watchedAdults + watchedChildren}) exceeds Room {selectedRoom.roomNumber} capacity of {selectedRoom.maxGuests} guests.
                </p>
              )}
            </div>

            {/* Guest Information */}
            <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6 sm:p-8 space-y-5">
              <h2 className="font-display text-2xl font-semibold">2. Primary Guest Details</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                    First Name *
                  </label>
                  <input
                    type="text"
                    placeholder="Eleanor"
                    {...register('firstName', { required: 'First name is required.' })}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm focus:outline-none focus:border-[#C6A66B]"
                  />
                  {errors.firstName && (
                    <p className="text-xs text-red-600 mt-1">{errors.firstName.message}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                    Last Name *
                  </label>
                  <input
                    type="text"
                    placeholder="Whitman"
                    {...register('lastName', { required: 'Last name is required.' })}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm focus:outline-none focus:border-[#C6A66B]"
                  />
                  {errors.lastName && (
                    <p className="text-xs text-red-600 mt-1">{errors.lastName.message}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    placeholder="guest@example.com"
                    {...register('email', {
                      required: 'Email is required.',
                      pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email.' },
                    })}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm focus:outline-none focus:border-[#C6A66B]"
                  />
                  {errors.email && (
                    <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    placeholder="+1 (415) 555-0142"
                    {...register('phone', { required: 'Phone number is required.' })}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm focus:outline-none focus:border-[#C6A66B]"
                  />
                  {errors.phone && (
                    <p className="text-xs text-red-600 mt-1">{errors.phone.message}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                  Billing Address (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Street address, City, State, ZIP"
                  {...register('address')}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm focus:outline-none focus:border-[#C6A66B]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                  Special Requests / Arrival Preferences
                </label>
                <textarea
                  rows={3}
                  placeholder="Feather-free pillows, evening arrival champagne, ocean-level balcony..."
                  {...register('specialRequests')}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm focus:outline-none focus:border-[#C6A66B]"
                />
              </div>
            </div>

            {/* Promo & Settlement Options */}
            <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6 sm:p-8 space-y-5">
              <h2 className="font-display text-2xl font-semibold">3. Offers &amp; Settlement</h2>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                  Promotional Coupon Code
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-4 h-4 text-[#C6A66B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="e.g. COASTAL15"
                      className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm uppercase focus:outline-none focus:border-[#C6A66B]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="px-5 py-2.5 rounded-lg border border-[#101B2D]/20 dark:border-white/20 text-xs font-semibold uppercase tracking-wider hover:border-[#C6A66B] transition-colors"
                  >
                    Apply
                  </button>
                </div>
                {couponFeedback && (
                  <p
                    className={`text-xs mt-1.5 font-medium ${
                      couponFeedback.ok
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {couponFeedback.text}
                  </p>
                )}
              </div>

              <div className="pt-2 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider">Folio Settlement Option</p>
                <label className="flex items-start gap-3 p-3.5 rounded-lg border border-[#101B2D]/15 dark:border-white/15 cursor-pointer">
                  <input
                    type="radio"
                    value="folio"
                    {...register('paymentChoice')}
                    className="mt-1 accent-[#C6A66B]"
                  />
                  <div className="text-sm">
                    <p className="font-medium">Pay at Front Desk / Invoice Folio</p>
                    <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1]">
                      Confirms reservation immediately and generates an itemized hotel folio payable at check-in or checkout.
                    </p>
                  </div>
                </label>

                {authMode === 'demo' && (
                  <label className="flex items-start gap-3 p-3.5 rounded-lg border border-[#101B2D]/15 dark:border-white/15 cursor-pointer">
                    <input
                      type="radio"
                      value="simulate_paid"
                      {...register('paymentChoice')}
                      className="mt-1 accent-[#C6A66B]"
                    />
                    <div className="text-sm flex-1">
                      <p className="font-medium flex items-center gap-2">
                        <CreditCard className="w-4 h-4 text-[#C6A66B]" />
                        <span>Simulate Paid Receipt Now (Demo Mode Only)</span>
                      </p>
                      <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1]">
                        Marks the demonstration invoice paid in full so you can preview settled receipts immediately. No real payment occurs.
                      </p>
                      {watchedPaymentChoice === 'simulate_paid' && (
                        <div className="mt-3">
                          <select
                            {...register('paymentMethod')}
                            className="px-3 py-1.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-xs"
                          >
                            <option value="online">Online Card (Simulated)</option>
                            <option value="card">Front Desk Card (Simulated)</option>
                            <option value="bank_transfer">Wire Transfer (Simulated)</option>
                          </select>
                        </div>
                      )}
                    </div>
                  </label>
                )}
              </div>
            </div>
          </div>

          {/* Right Live Pricing Summary */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 overflow-hidden">
              {selectedRoom && (
                <div className="aspect-[16/10] w-full overflow-hidden">
                  <HotelImage
                    src={selectedRoom.images[0]}
                    alt={selectedRoom.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div className="p-6 sm:p-8 space-y-5">
                {selectedRoom && (
                  <div className="pb-4 border-b border-[#101B2D]/10 dark:border-white/10">
                    <p className="text-xs uppercase tracking-[0.16em] text-[#9A7B3E] dark:text-[#C6A66B] font-semibold">
                      {selectedCategory?.name || 'Luxury Accommodation'} · Room {selectedRoom.roomNumber}
                    </p>
                    <h3 className="font-display text-2xl font-semibold mt-1">{selectedRoom.title}</h3>
                    <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1] mt-1">
                      {selectedRoom.sizeSqFt} sq ft · {selectedRoom.bedType} · Up to {selectedRoom.maxGuests} guests
                    </p>
                  </div>
                )}

                {pricing && selectedRoom ? (
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-[#5C6470] dark:text-[#A0A6B1]">
                        {formatUsd(selectedRoom.pricePerNight)} × {pricing.nights} nights
                      </span>
                      <span className="font-mono-tabular">{formatUsd(pricing.roomSubtotal)}</span>
                    </div>
                    {pricing.discountAmount > 0 && (
                      <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                        <span>Offer ({appliedCouponCode})</span>
                        <span className="font-mono-tabular">-{formatUsd(pricing.discountAmount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-[#5C6470] dark:text-[#A0A6B1]">
                        Occupancy Tax ({pricing.taxRatePercent}%)
                      </span>
                      <span className="font-mono-tabular">{formatUsd(pricing.taxAmount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#5C6470] dark:text-[#A0A6B1]">
                        Resort Fee ({formatUsd(pricing.resortFeePerNight)}/night)
                      </span>
                      <span className="font-mono-tabular">{formatUsd(pricing.resortFee)}</span>
                    </div>

                    <div className="pt-3 border-t border-[#101B2D]/10 dark:border-white/10 flex justify-between items-baseline">
                      <span className="font-semibold text-base">Estimated Total (USD)</span>
                      <span className="font-mono-tabular text-2xl font-semibold text-[#101B2D] dark:text-[#C6A66B]">
                        {formatUsd(pricing.grandTotal)}
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-[#5C6470] dark:text-[#A0A6B1]">
                    Select valid check-in and check-out dates to view itemized pricing.
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting || Boolean(dateValidationError) || !roomAvailable}
                  className="w-full py-3.5 px-6 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-[0.16em] hover:opacity-90 transition-opacity disabled:opacity-45"
                >
                  {isSubmitting ? 'Confirming Reservation...' : 'Confirm Reservation'}
                </button>

                <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1] leading-relaxed">
                  {settings.cancellationPolicy}
                </p>
              </div>
            </div>
          </div>
        </form>
      </section>
    </PublicLayout>
  );
};
