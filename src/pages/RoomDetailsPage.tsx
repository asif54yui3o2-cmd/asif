import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { addDays, format } from 'date-fns';
import { ArrowLeft, Calendar, Check, Users } from 'lucide-react';
import { HotelImage } from '../components/HotelImage';
import { PublicLayout } from '../components/PublicLayout';
import { StatusLabel } from '../components/StatusLabel';
import { useHotelData } from '../context/HotelDataContext';
import {
  calculateBookingPricing,
  calculateNights,
  formatUsd,
  isRoomAvailableForDates,
  suggestAlternativeDates,
  validateStayDates,
} from '../lib/bookingEngine';

export const RoomDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { rooms, categories, settings, availabilityBlocks, reservations } = useHotelData();

  const room = rooms.find((r) => r.id === id);
  const category = categories.find((c) => c.id === room?.categoryId);

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [checkIn, setCheckIn] = useState(
    searchParams.get('checkIn') || format(addDays(new Date(), 1), 'yyyy-MM-dd')
  );
  const [checkOut, setCheckOut] = useState(
    searchParams.get('checkOut') || format(addDays(new Date(), 4), 'yyyy-MM-dd')
  );
  const [adults, setAdults] = useState(Number(searchParams.get('adults') || 2));
  const [children, setChildren] = useState(Number(searchParams.get('children') || 0));

  const dateError = useMemo(() => validateStayDates(checkIn, checkOut), [checkIn, checkOut]);
  const nights = useMemo(() => calculateNights(checkIn, checkOut) || 1, [checkIn, checkOut]);

  const available = useMemo(() => {
    if (!room || dateError) return false;
    return isRoomAvailableForDates(room, checkIn, checkOut, availabilityBlocks, reservations);
  }, [availabilityBlocks, checkIn, checkOut, dateError, reservations, room]);

  const alternativeDates = useMemo(() => {
    if (!room || available || dateError || room.status === 'maintenance') return null;
    return suggestAlternativeDates(room, checkIn, nights, availabilityBlocks, reservations);
  }, [available, availabilityBlocks, checkIn, dateError, nights, reservations, room]);

  const pricing = useMemo(() => {
    if (!room) return null;
    return calculateBookingPricing({
      pricePerNight: room.pricePerNight,
      nights,
      settings,
    });
  }, [nights, room, settings]);

  if (!room) {
    return (
      <PublicLayout>
        <div className="max-w-3xl mx-auto px-6 py-24 text-center">
          <h1 className="font-display text-3xl font-semibold">Suite Not Found</h1>
          <p className="text-sm text-[#5C6470] dark:text-[#A0A6B1] mt-2">
            The requested room record could not be located.
          </p>
          <Link
            to="/rooms"
            className="inline-block mt-6 px-5 py-2.5 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider"
          >
            Back to Rooms &amp; Suites
          </Link>
        </div>
      </PublicLayout>
    );
  }

  const totalGuests = adults + children;
  const capacityExceeded = totalGuests > room.maxGuests;

  const handleReserve = () => {
    if (dateError || !available || capacityExceeded) return;
    navigate(
      `/book?roomId=${room.id}&checkIn=${encodeURIComponent(checkIn)}&checkOut=${encodeURIComponent(
        checkOut
      )}&adults=${adults}&children=${children}`
    );
  };

  return (
    <PublicLayout>
      <div className="max-w-[1320px] mx-auto px-6 py-10">
        <Link
          to="/rooms"
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#5C6470] dark:text-[#A0A6B1] hover:text-[#101B2D] dark:hover:text-white mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Rooms &amp; Suites</span>
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Left: Gallery & Details */}
          <div className="lg:col-span-7 space-y-8">
            <div className="space-y-3">
              <div className="aspect-[16/10] rounded-xl overflow-hidden bg-[#101B2D] border border-[#101B2D]/10 dark:border-white/10">
                <HotelImage
                  src={room.images[selectedImageIdx] || room.images[0]}
                  alt={`${room.title} view ${selectedImageIdx + 1}`}
                  className="w-full h-full object-cover"
                />
              </div>
              {room.images.length > 1 && (
                <div className="grid grid-cols-4 gap-3">
                  {room.images.map((img, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedImageIdx(idx)}
                      className={`aspect-[4/3] rounded-lg overflow-hidden border-2 transition-colors ${
                        idx === selectedImageIdx
                          ? 'border-[#C6A66B]'
                          : 'border-transparent opacity-75 hover:opacity-100'
                      }`}
                    >
                      <HotelImage
                        src={img}
                        alt={`${room.title} thumbnail ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                <span className="text-xs text-[#5C6470] dark:text-[#A0A6B1]">
                  Room {room.roomNumber} · Floor {room.floor} · {category?.name || 'Suite'}
                </span>
                <StatusLabel
                  status={
                    room.status === 'maintenance'
                      ? 'maintenance'
                      : available
                      ? 'available'
                      : 'occupied'
                  }
                />
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-balance">
                {room.title}
              </h1>
              <p className="mt-4 text-base text-[#5C6470] dark:text-[#A0A6B1] leading-relaxed">
                {room.description}
              </p>
            </div>

            {/* Specifications */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-6 border-y border-[#101B2D]/10 dark:border-white/10 text-sm">
              <div>
                <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1]">Interior Area</p>
                <p className="font-semibold mt-1">{room.sizeSqFt} sq ft</p>
              </div>
              <div>
                <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1]">Bedding</p>
                <p className="font-semibold mt-1">{room.bedType}</p>
              </div>
              <div>
                <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1]">Max Occupancy</p>
                <p className="font-semibold mt-1">{room.maxGuests} Guests</p>
              </div>
              <div>
                <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1]">Check-In / Out</p>
                <p className="font-semibold mt-1">
                  {settings.checkInTime} / {settings.checkOutTime}
                </p>
              </div>
            </div>

            {/* Amenities */}
            <div>
              <h2 className="font-display text-2xl font-semibold mb-4">In-Suite Amenities</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {room.amenities.map((item) => (
                  <div key={item} className="flex items-center gap-2.5 text-sm">
                    <Check className="w-4 h-4 text-[#C6A66B] shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Interactive Reservation Widget */}
          <div className="lg:col-span-5">
            <div className="sticky top-24 rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6 sm:p-7 space-y-5">
              <div className="flex items-baseline justify-between pb-4 border-b border-[#101B2D]/10 dark:border-white/10">
                <div>
                  <span className="font-mono-tabular text-3xl font-semibold">
                    {formatUsd(room.pricePerNight)}
                  </span>
                  <span className="text-xs text-[#5C6470] dark:text-[#A0A6B1]"> / night</span>
                </div>
                <span className="text-xs text-[#5C6470] dark:text-[#A0A6B1]">
                  Room {room.roomNumber}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C6470] dark:text-[#A0A6B1] mb-1">
                    Check-In
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-[#C6A66B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="date"
                      value={checkIn}
                      min={format(new Date(), 'yyyy-MM-dd')}
                      onChange={(e) => setCheckIn(e.target.value)}
                      className="w-full pl-9 pr-2.5 py-2.5 rounded-lg border border-[#101B2D]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#101B2D] text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C6470] dark:text-[#A0A6B1] mb-1">
                    Check-Out
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-[#C6A66B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="date"
                      value={checkOut}
                      min={checkIn}
                      onChange={(e) => setCheckOut(e.target.value)}
                      className="w-full pl-9 pr-2.5 py-2.5 rounded-lg border border-[#101B2D]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#101B2D] text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C6470] dark:text-[#A0A6B1] mb-1">
                    Adults
                  </label>
                  <div className="relative">
                    <Users className="w-4 h-4 text-[#C6A66B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      value={adults}
                      onChange={(e) => setAdults(Number(e.target.value))}
                      className="w-full pl-9 pr-2.5 py-2.5 rounded-lg border border-[#101B2D]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#101B2D] text-xs"
                    >
                      {[1, 2, 3, 4, 5, 6].map((n) => (
                        <option key={n} value={n}>
                          {n} {n === 1 ? 'Adult' : 'Adults'}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C6470] dark:text-[#A0A6B1] mb-1">
                    Children
                  </label>
                  <select
                    value={children}
                    onChange={(e) => setChildren(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#101B2D]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#101B2D] text-xs"
                  >
                    {[0, 1, 2, 3, 4].map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? 'Child' : 'Children'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Validation & Availability Feedback */}
              {dateError && (
                <div className="rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-3 text-xs text-red-700 dark:text-red-300">
                  {dateError}
                </div>
              )}

              {capacityExceeded && (
                <div className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-3 text-xs text-amber-800 dark:text-amber-300">
                  This suite accommodates up to {room.maxGuests} guests. Please adjust guest counts or choose a Family Suite.
                </div>
              )}

              {!dateError && !available && (
                <div className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-3.5 text-xs text-amber-900 dark:text-amber-200 space-y-2">
                  <p className="font-semibold">
                    {room.status === 'maintenance'
                      ? 'Room is currently scheduled for maintenance.'
                      : 'Unavailable for your selected dates.'}
                  </p>
                  {alternativeDates && (
                    <button
                      type="button"
                      onClick={() => {
                        setCheckIn(alternativeDates.checkIn);
                        setCheckOut(alternativeDates.checkOut);
                      }}
                      className="underline font-semibold text-[#101B2D] dark:text-[#C6A66B]"
                    >
                      Try next open dates: {alternativeDates.checkIn} to {alternativeDates.checkOut}
                    </button>
                  )}
                </div>
              )}

              {/* Live Price Breakdown */}
              {!dateError && pricing && (
                <div className="pt-4 border-t border-[#101B2D]/10 dark:border-white/10 space-y-2 text-sm">
                  <div className="flex justify-between text-[#5C6470] dark:text-[#A0A6B1]">
                    <span>
                      {formatUsd(room.pricePerNight)} × {pricing.nights}{' '}
                      {pricing.nights === 1 ? 'night' : 'nights'}
                    </span>
                    <span className="font-mono-tabular text-[#101B2D] dark:text-[#F4F1EA]">
                      {formatUsd(pricing.roomSubtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#5C6470] dark:text-[#A0A6B1]">
                    <span>Occupancy Tax ({pricing.taxRatePercent}%)</span>
                    <span className="font-mono-tabular text-[#101B2D] dark:text-[#F4F1EA]">
                      {formatUsd(pricing.taxAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#5C6470] dark:text-[#A0A6B1]">
                    <span>Resort Fee ({formatUsd(pricing.resortFeePerNight)}/night)</span>
                    <span className="font-mono-tabular text-[#101B2D] dark:text-[#F4F1EA]">
                      {formatUsd(pricing.resortFee)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-3 border-t border-[#101B2D]/10 dark:border-white/10 font-semibold text-base">
                    <span>Estimated Total</span>
                    <span className="font-mono-tabular">{formatUsd(pricing.grandTotal)}</span>
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={Boolean(dateError) || !available || capacityExceeded}
                onClick={handleReserve}
                className="w-full py-3.5 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-[0.16em] hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Reserve Now
              </button>
              <p className="text-[11px] text-center text-[#5C6470] dark:text-[#A0A6B1]">
                {settings.cancellationPolicy}
              </p>
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
};
