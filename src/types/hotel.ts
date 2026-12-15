export type UserRole =
  | 'super_admin'
  | 'hotel_manager'
  | 'receptionist'
  | 'accountant'
  | 'guest';

export type ReservationStatus =
  | 'pending'
  | 'confirmed'
  | 'checked_in'
  | 'checked_out'
  | 'cancelled'
  | 'no_show';

export type RoomStatus = 'available' | 'occupied' | 'maintenance';
export type PaymentMethod = 'card' | 'cash' | 'bank_transfer' | 'online' | 'other';
export type PaymentStatus = 'unpaid' | 'partial' | 'paid' | 'refunded';

export const HOTEL_IMAGES = {
  hero: '/src/assets/images/hero_grandhaven_estate_1797307888104.jpg',
  presidential: '/src/assets/images/suite_presidential_coastal_1797307887943.jpg',
  deluxeKing: '/src/assets/images/room_deluxe_king_1797307888785.jpg',
  dining: '/src/assets/images/dining_coastal_terrace_1797307889417.jpg',
  spaPool: '/src/assets/images/spa_infinity_pool_1797307889784.jpg',
  lobby: '/src/assets/images/lobby_grand_pavilion_1797307890428.jpg',
} as const;

export interface UserAccount {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  status: 'active' | 'suspended';
  phone?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GuestProfile {
  id: string;
  userId?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address?: string;
  notes?: string;
  vipTier?: 'standard' | 'gold' | 'platinum';
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RoomCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  baseRate: number;
  sizeSqFt: number;
  bedType: string;
  maxGuests: number;
  amenities: string[];
  images: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Room {
  id: string;
  roomNumber: string;
  floor: number;
  categoryId: string;
  title: string;
  description: string;
  sizeSqFt: number;
  bedType: string;
  maxAdults: number;
  maxChildren: number;
  maxGuests: number;
  pricePerNight: number;
  amenities: string[];
  images: string[];
  status: RoomStatus;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StatusHistoryEntry {
  status: ReservationStatus;
  changedAt: string;
  changedBy: string;
  note?: string;
}

export interface Reservation {
  id: string;
  bookingRef: string;
  userId?: string;
  guestId: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  roomId: string;
  roomNumber: string;
  roomTitle: string;
  categoryName: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  adults: number;
  children: number;
  status: ReservationStatus;
  source: 'website' | 'walk_in' | 'phone' | 'concierge';
  specialRequests?: string;
  internalNotes?: string;
  couponCode?: string;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  resortFee: number;
  grandTotal: number;
  invoiceId: string;
  statusHistory?: StatusHistoryEntry[];
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AvailabilityBlock {
  id: string;
  roomId: string;
  reservationId: string;
  checkIn: string;
  checkOut: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: string;
  receiptNumber: string;
  reservationId: string;
  invoiceId: string;
  userId?: string;
  guestName: string;
  amount: number;
  type: 'payment' | 'refund';
  method: PaymentMethod;
  transactionRef: string;
  status: 'recorded' | 'refunded' | 'pending';
  notes?: string;
  recordedBy: string;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  reservationId: string;
  bookingRef: string;
  userId?: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  guestAddress?: string;
  roomNumber: string;
  roomCategory: string;
  bedType: string;
  checkIn: string;
  checkOut: string;
  dueDate: string;
  nights: number;
  guestsCount: number;
  subtotal: number;
  discountAmount: number;
  taxRate: number;
  taxAmount: number;
  resortFee: number;
  additionalCharges: number;
  grandTotal: number;
  amountPaid: number;
  balanceDue: number;
  paymentStatus: PaymentStatus;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceItem {
  id: string;
  invoiceId: string;
  userId?: string;
  category: 'room' | 'extra_service' | 'restaurant' | 'additional_fee';
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
  createdAt: string;
  updatedAt: string;
}

export interface RestaurantMenuItem {
  id: string;
  name: string;
  category: 'Appetizers' | 'Coastal Mains' | 'Cellar & Cocktails' | 'Desserts' | 'Breakfast';
  description: string;
  price: number;
  dietary?: string;
  available: boolean;
  image: string;
  createdAt: string;
  updatedAt: string;
}

export interface RestaurantOrderItem {
  menuItemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface RestaurantOrder {
  id: string;
  orderNumber: string;
  orderType: 'dine_in' | 'room_service' | 'table_reservation';
  userId?: string;
  guestName: string;
  guestEmail?: string;
  guestPhone?: string;
  reservationId?: string;
  roomNumber?: string;
  tableOrTime: string;
  partySize: number;
  items?: RestaurantOrderItem[];
  totalAmount: number;
  status: 'pending' | 'confirmed' | 'preparing' | 'served' | 'cancelled';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  value: number;
  startDate: string;
  endDate: string;
  minBookingAmount: number;
  usageLimit: number;
  usageCount: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  guestName: string;
  guestLocation: string;
  roomTitle: string;
  rating: number;
  comment: string;
  approved: boolean;
  stayDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface StaffMember {
  id: string;
  fullName: string;
  roleTitle: string;
  systemRole: Exclude<UserRole, 'guest'>;
  department: string;
  bio: string;
  active: boolean;
  featuredOnAbout: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface HotelSettings {
  id: string;
  hotelName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  currency: string;
  taxRatePercent: number;
  resortFeePerNight: number;
  checkInTime: string;
  checkOutTime: string;
  cancellationPolicy: string;
  invoicePrefix: string;
  receiptPrefix: string;
  defaultPrintFormat: 'a4' | 'thermal';
  mapLat: number;
  mapLng: number;
  heroHeadline: string;
  heroSubheading: string;
  aboutStory: string;
  socialInstagram?: string;
  socialFacebook?: string;
  socialX?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityLog {
  id: string;
  actorName: string;
  actorRole: UserRole | 'system';
  action: string;
  entityType: string;
  entityId?: string;
  summary: string;
  createdAt: string;
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  createdAt: string;
}
