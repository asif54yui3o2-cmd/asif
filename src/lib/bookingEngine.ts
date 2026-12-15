import { addDays, differenceInCalendarDays, format, isBefore, parseISO, startOfDay } from 'date-fns';
import {
  AvailabilityBlock,
  Coupon,
  HotelSettings,
  Reservation,
  Room,
} from '../types/hotel';

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function calculateNights(checkIn: string, checkOut: string): number {
  if (!checkIn || !checkOut) return 0;
  try {
    const start = startOfDay(parseISO(checkIn));
    const end = startOfDay(parseISO(checkOut));
    const diff = differenceInCalendarDays(end, start);
    return diff > 0 ? diff : 0;
  } catch {
    return 0;
  }
}

export function validateStayDates(checkIn: string, checkOut: string): string | null {
  if (!checkIn || !checkOut) return 'Please select both check-in and check-out dates.';
  const today = startOfDay(new Date());
  const start = startOfDay(parseISO(checkIn));
  const end = startOfDay(parseISO(checkOut));
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return 'Invalid date selection.';
  }
  if (isBefore(start, today)) {
    return 'Check-in date cannot be in the past.';
  }
  if (!isBefore(start, end)) {
    return 'Check-out date must be after check-in date.';
  }
  const nights = differenceInCalendarDays(end, start);
  if (nights > 90) {
    return 'Online bookings are limited to 90 nights. Please contact concierge for extended stays.';
  }
  return null;
}

export function datesOverlap(startA: string, endA: string, startB: string, endB: string): boolean {
  // Half-open [checkIn, checkOut) so same-day turnover is allowed
  return startA < endB && endA > startB;
}

export function isRoomAvailableForDates(
  room: Room,
  checkIn: string,
  checkOut: string,
  blocks: AvailabilityBlock[],
  reservations: Reservation[],
  ignoreReservationId?: string
): boolean {
  if (room.status === 'maintenance') return false;
  if (!checkIn || !checkOut) return room.status === 'available';

  // Prefer active reservations if loaded, otherwise check non-PII availabilityBlocks
  const blockingReservations = reservations.filter(
    (res) =>
      res.roomId === room.id &&
      res.id !== ignoreReservationId &&
      !['cancelled', 'checked_out', 'no_show'].includes(res.status)
  );

  for (const res of blockingReservations) {
    if (datesOverlap(checkIn, checkOut, res.checkIn, res.checkOut)) {
      return false;
    }
  }

  const blockingEntries = blocks.filter(
    (b) =>
      b.roomId === room.id &&
      b.active &&
      b.reservationId !== ignoreReservationId
  );

  for (const block of blockingEntries) {
    if (datesOverlap(checkIn, checkOut, block.checkIn, block.checkOut)) {
      return false;
    }
  }

  return true;
}

export function suggestAlternativeDates(
  room: Room,
  desiredCheckIn: string,
  nights: number,
  blocks: AvailabilityBlock[],
  reservations: Reservation[]
): { checkIn: string; checkOut: string } | null {
  const safeNights = Math.max(1, nights);
  const start = parseISO(desiredCheckIn);
  if (Number.isNaN(start.getTime())) return null;

  for (let offset = 1; offset <= 30; offset++) {
    const candidateIn = format(addDays(start, offset), 'yyyy-MM-dd');
    const candidateOut = format(addDays(start, offset + safeNights), 'yyyy-MM-dd');
    if (isRoomAvailableForDates(room, candidateIn, candidateOut, blocks, reservations)) {
      return { checkIn: candidateIn, checkOut: candidateOut };
    }
  }
  return null;
}

export interface CouponValidationResult {
  valid: boolean;
  discountAmount: number;
  message: string;
  coupon?: Coupon;
}

export function validateCouponCode(
  rawCode: string,
  subtotal: number,
  coupons: Coupon[]
): CouponValidationResult {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return { valid: false, discountAmount: 0, message: 'Enter a promo code.' };
  }
  const coupon = coupons.find((c) => c.code.toUpperCase() === code);
  if (!coupon) {
    return { valid: false, discountAmount: 0, message: 'Coupon code not found.' };
  }
  if (!coupon.active) {
    return { valid: false, discountAmount: 0, message: 'This offer is no longer active.' };
  }
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  if (coupon.startDate && todayStr < coupon.startDate) {
    return { valid: false, discountAmount: 0, message: `Offer begins on ${coupon.startDate}.` };
  }
  if (coupon.endDate && todayStr > coupon.endDate) {
    return { valid: false, discountAmount: 0, message: 'This coupon has expired.' };
  }
  if (coupon.usageLimit > 0 && coupon.usageCount >= coupon.usageLimit) {
    return { valid: false, discountAmount: 0, message: 'Usage limit reached for this code.' };
  }
  if (subtotal < coupon.minBookingAmount) {
    return {
      valid: false,
      discountAmount: 0,
      message: `Minimum stay subtotal of ${formatUsd(coupon.minBookingAmount)} required.`,
    };
  }

  const discountAmount =
    coupon.discountType === 'percentage'
      ? roundCurrency((subtotal * coupon.value) / 100)
      : roundCurrency(Math.min(subtotal, coupon.value));

  return {
    valid: true,
    discountAmount,
    message:
      coupon.discountType === 'percentage'
        ? `${coupon.value}% off applied (-${formatUsd(discountAmount)})`
        : `${formatUsd(discountAmount)} credit applied`,
    coupon,
  };
}

export interface PricingBreakdown {
  nights: number;
  roomSubtotal: number;
  discountAmount: number;
  taxableAmount: number;
  taxRatePercent: number;
  taxAmount: number;
  resortFeePerNight: number;
  resortFee: number;
  additionalCharges: number;
  grandTotal: number;
}

export function calculateBookingPricing(params: {
  pricePerNight: number;
  nights: number;
  settings: HotelSettings;
  discountAmount?: number;
  additionalCharges?: number;
}): PricingBreakdown {
  const nights = Math.max(1, params.nights);
  const roomSubtotal = roundCurrency(params.pricePerNight * nights);
  const discountAmount = roundCurrency(Math.min(roomSubtotal, params.discountAmount || 0));
  const additionalCharges = roundCurrency(params.additionalCharges || 0);
  const taxableAmount = roundCurrency(Math.max(0, roomSubtotal - discountAmount + additionalCharges));
  const taxRatePercent = params.settings.taxRatePercent;
  const taxAmount = roundCurrency((taxableAmount * taxRatePercent) / 100);
  const resortFeePerNight = params.settings.resortFeePerNight;
  const resortFee = roundCurrency(resortFeePerNight * nights);
  const grandTotal = roundCurrency(taxableAmount + taxAmount + resortFee);

  return {
    nights,
    roomSubtotal,
    discountAmount,
    taxableAmount,
    taxRatePercent,
    taxAmount,
    resortFeePerNight,
    resortFee,
    additionalCharges,
    grandTotal,
  };
}

export function generateBookingReference(): string {
  const year = new Date().getFullYear();
  const suffix = Math.floor(1000 + Math.random() * 9000);
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const c1 = letters[Math.floor(Math.random() * letters.length)];
  const c2 = letters[Math.floor(Math.random() * letters.length)];
  return `GH-${year}-${c1}${c2}${suffix}`;
}
