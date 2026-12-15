import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_HOTEL_SETTINGS,
  SEED_ACTIVITY_LOGS,
  SEED_AVAILABILITY_BLOCKS,
  SEED_COUPONS,
  SEED_GUESTS,
  SEED_INVOICE_ITEMS,
  SEED_INVOICES,
  SEED_MENU_ITEMS,
  SEED_PAYMENTS,
  SEED_RESERVATIONS,
  SEED_RESTAURANT_ORDERS,
  SEED_REVIEWS,
  SEED_ROOM_CATEGORIES,
  SEED_ROOMS,
  SEED_STAFF,
} from '../data/seedData';
import {
  calculateBookingPricing,
  calculateNights,
  generateBookingReference,
  isRoomAvailableForDates,
  roundCurrency,
  validateCouponCode,
  validateStayDates,
} from '../lib/bookingEngine';
import { db, handleFirestoreError, isFirebaseConfigured, OperationType, testConnection } from '../lib/firebase';
import {
  ActivityLog,
  AvailabilityBlock,
  ContactInquiry,
  Coupon,
  GuestProfile,
  HotelSettings,
  Invoice,
  InvoiceItem,
  Payment,
  PaymentMethod,
  Reservation,
  ReservationStatus,
  RestaurantMenuItem,
  RestaurantOrder,
  Review,
  Room,
  RoomCategory,
  StaffMember,
} from '../types/hotel';
import { useAuth } from './AuthContext';

interface HotelStoreData {
  settings: HotelSettings;
  categories: RoomCategory[];
  rooms: Room[];
  guests: GuestProfile[];
  reservations: Reservation[];
  availabilityBlocks: AvailabilityBlock[];
  invoices: Invoice[];
  invoiceItems: InvoiceItem[];
  payments: Payment[];
  menuItems: RestaurantMenuItem[];
  restaurantOrders: RestaurantOrder[];
  coupons: Coupon[];
  reviews: Review[];
  staff: StaffMember[];
  activityLogs: ActivityLog[];
  newsletterEmails: string[];
  contactInquiries: ContactInquiry[];
}

const STORE_KEY = 'grandhaven_store_v1';

function buildInitialSeedStore(): HotelStoreData {
  return {
    settings: DEFAULT_HOTEL_SETTINGS,
    categories: SEED_ROOM_CATEGORIES,
    rooms: SEED_ROOMS,
    guests: SEED_GUESTS,
    reservations: SEED_RESERVATIONS,
    availabilityBlocks: SEED_AVAILABILITY_BLOCKS,
    invoices: SEED_INVOICES,
    invoiceItems: SEED_INVOICE_ITEMS,
    payments: SEED_PAYMENTS,
    menuItems: SEED_MENU_ITEMS,
    restaurantOrders: SEED_RESTAURANT_ORDERS,
    coupons: SEED_COUPONS,
    reviews: SEED_REVIEWS,
    staff: SEED_STAFF,
    activityLogs: SEED_ACTIVITY_LOGS,
    newsletterEmails: [],
    contactInquiries: [],
  };
}

function loadStore(): HotelStoreData {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<HotelStoreData>;
      const seed = buildInitialSeedStore();
      return {
        ...seed,
        ...parsed,
        settings: parsed.settings || seed.settings,
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return buildInitialSeedStore();
}

function saveStore(data: HotelStoreData) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage write errors
  }
}

function normalizeDoc<T>(raw: Record<string, unknown>): T {
  const copy: Record<string, unknown> = { ...raw };
  for (const key of ['createdAt', 'updatedAt']) {
    const val = copy[key] as { toDate?: () => Date } | string | undefined;
    if (val && typeof val === 'object' && typeof val.toDate === 'function') {
      copy[key] = val.toDate().toISOString();
    }
  }
  return copy as T;
}

export interface CreateReservationInput {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address?: string;
  roomId: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  specialRequests?: string;
  couponCode?: string;
  source?: 'website' | 'walk_in' | 'phone' | 'concierge';
  initialStatus?: ReservationStatus;
  simulateInitialPayment?: boolean;
  paymentMethod?: PaymentMethod;
}

interface HotelDataContextValue extends HotelStoreData {
  loading: boolean;
  cloudSynced: boolean;
  syncDemoCatalogToCloud: () => Promise<void>;
  refreshFromCloud: () => Promise<void>;
  createReservation: (input: CreateReservationInput) => Promise<{ reservation: Reservation; invoice: Invoice }>;
  updateReservationStatus: (reservationId: string, status: ReservationStatus, note?: string) => Promise<void>;
  updateReservationDetails: (
    reservationId: string,
    updates: Partial<Pick<Reservation, 'checkIn' | 'checkOut' | 'adults' | 'children' | 'specialRequests' | 'internalNotes'>>
  ) => Promise<void>;
  recordPayment: (params: {
    invoiceId: string;
    amount: number;
    method: PaymentMethod;
    type: 'payment' | 'refund';
    transactionRef?: string;
    notes?: string;
  }) => Promise<Payment>;
  addExtraChargeToInvoice: (params: {
    invoiceId: string;
    category: 'extra_service' | 'restaurant' | 'additional_fee';
    description: string;
    quantity: number;
    unitPrice: number;
  }) => Promise<void>;
  saveRoom: (room: Omit<Room, 'createdAt' | 'updatedAt'> & { createdAt?: string }) => Promise<void>;
  deleteRoom: (roomId: string) => Promise<void>;
  saveCategory: (cat: Omit<RoomCategory, 'createdAt' | 'updatedAt'> & { createdAt?: string }) => Promise<void>;
  updateGuestProfile: (guestId: string, updates: Partial<GuestProfile>) => Promise<void>;
  saveMenuItem: (item: Omit<RestaurantMenuItem, 'createdAt' | 'updatedAt'> & { createdAt?: string }) => Promise<void>;
  deleteMenuItem: (itemId: string) => Promise<void>;
  createRestaurantOrder: (
    order: Omit<RestaurantOrder, 'id' | 'orderNumber' | 'createdAt' | 'updatedAt'>
  ) => Promise<RestaurantOrder>;
  updateRestaurantOrderStatus: (orderId: string, status: RestaurantOrder['status']) => Promise<void>;
  saveCoupon: (coupon: Omit<Coupon, 'createdAt' | 'updatedAt'> & { createdAt?: string }) => Promise<void>;
  updateReview: (reviewId: string, approved: boolean) => Promise<void>;
  submitReview: (review: Omit<Review, 'id' | 'approved' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  saveStaffMember: (member: Omit<StaffMember, 'createdAt' | 'updatedAt'> & { createdAt?: string }) => Promise<void>;
  updateSettings: (updates: Partial<HotelSettings>) => Promise<void>;
  subscribeNewsletter: (email: string) => void;
  submitContactInquiry: (inquiry: Omit<ContactInquiry, 'id' | 'createdAt'>) => ContactInquiry;
  resetDemoData: () => void;
}

const HotelDataContext = createContext<HotelDataContextValue | undefined>(undefined);

export const HotelDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, authReady, authMode, isStaff } = useAuth();
  const [store, setStore] = useState<HotelStoreData>(() => loadStore());
  const [loading, setLoading] = useState<boolean>(false);
  const [cloudSynced, setCloudSynced] = useState<boolean>(false);

  const commitStore = useCallback((updater: (prev: HotelStoreData) => HotelStoreData) => {
    setStore((prev) => {
      const next = updater(prev);
      saveStore(next);
      return next;
    });
  }, []);

  const appendActivityLog = useCallback(
    async (
      action: string,
      entityType: string,
      summary: string,
      entityId?: string
    ) => {
      const logEntry: ActivityLog = {
        id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        actorName: user?.displayName || 'Guest User',
        actorRole: user?.role || 'guest',
        action,
        entityType,
        entityId,
        summary,
        createdAt: new Date().toISOString(),
      };
      commitStore((prev) => ({
        ...prev,
        activityLogs: [logEntry, ...prev.activityLogs].slice(0, 200),
      }));

      if (authMode === 'firebase' && db && isStaff) {
        try {
          await setDoc(doc(db, 'activityLogs', logEntry.id), {
            id: logEntry.id,
            actorName: logEntry.actorName,
            actorRole: logEntry.actorRole,
            action: logEntry.action,
            entityType: logEntry.entityType,
            entityId: logEntry.entityId || '',
            summary: logEntry.summary,
            createdAt: serverTimestamp(),
          });
        } catch {
          // Non-fatal audit write
        }
      }
    },
    [authMode, commitStore, isStaff, user]
  );

  const refreshFromCloud = useCallback(async () => {
    if (!isFirebaseConfigured || !db) return;
    setLoading(true);
    try {
      const [catSnap, roomSnap, menuSnap, settingsSnap, reviewSnap, availSnap, couponSnap, staffSnap] =
        await Promise.all([
          getDocs(query(collection(db, 'roomCategories'), limit(50))),
          getDocs(query(collection(db, 'rooms'), limit(100))),
          getDocs(query(collection(db, 'restaurantMenu'), limit(100))),
          getDocs(query(collection(db, 'hotelSettings'), limit(5))),
          getDocs(query(collection(db, 'reviews'), where('approved', '==', true), limit(50))),
          getDocs(query(collection(db, 'availabilityBlocks'), where('active', '==', true), limit(200))),
          getDocs(query(collection(db, 'coupons'), where('active', '==', true), limit(50))),
          getDocs(query(collection(db, 'staff'), where('featuredOnAbout', '==', true), limit(50))),
        ]);

      const updates: Partial<HotelStoreData> = {};
      if (!catSnap.empty) {
        updates.categories = catSnap.docs.map((d) => normalizeDoc<RoomCategory>(d.data()));
      }
      if (!roomSnap.empty) {
        updates.rooms = roomSnap.docs.map((d) => normalizeDoc<Room>(d.data()));
      }
      if (!menuSnap.empty) {
        updates.menuItems = menuSnap.docs.map((d) => normalizeDoc<RestaurantMenuItem>(d.data()));
      }
      if (!settingsSnap.empty) {
        updates.settings = normalizeDoc<HotelSettings>(settingsSnap.docs[0].data());
      }
      if (!reviewSnap.empty) {
        updates.reviews = reviewSnap.docs.map((d) => normalizeDoc<Review>(d.data()));
      }
      if (!availSnap.empty) {
        updates.availabilityBlocks = availSnap.docs.map((d) => normalizeDoc<AvailabilityBlock>(d.data()));
      }
      if (!couponSnap.empty) {
        updates.coupons = couponSnap.docs.map((d) => normalizeDoc<Coupon>(d.data()));
      }
      if (!staffSnap.empty) {
        updates.staff = staffSnap.docs.map((d) => normalizeDoc<StaffMember>(d.data()));
      }

      // Scoped private reads only when authenticated in Firebase mode
      if (authMode === 'firebase' && user) {
        const resQuery = isStaff
          ? query(collection(db, 'reservations'), limit(100))
          : query(collection(db, 'reservations'), where('userId', '==', user.id), limit(50));
        const invQuery = isStaff
          ? query(collection(db, 'invoices'), limit(100))
          : query(collection(db, 'invoices'), where('userId', '==', user.id), limit(50));
        const payQuery = isStaff
          ? query(collection(db, 'payments'), limit(100))
          : query(collection(db, 'payments'), where('userId', '==', user.id), limit(50));
        const guestQuery = isStaff
          ? query(collection(db, 'guests'), limit(100))
          : query(collection(db, 'guests'), where('userId', '==', user.id), limit(20));

        const [resSnap, invSnap, paySnap, guestSnap] = await Promise.all([
          getDocs(resQuery),
          getDocs(invQuery),
          getDocs(payQuery),
          getDocs(guestQuery),
        ]);

        if (!resSnap.empty) updates.reservations = resSnap.docs.map((d) => normalizeDoc<Reservation>(d.data()));
        if (!invSnap.empty) updates.invoices = invSnap.docs.map((d) => normalizeDoc<Invoice>(d.data()));
        if (!paySnap.empty) updates.payments = paySnap.docs.map((d) => normalizeDoc<Payment>(d.data()));
        if (!guestSnap.empty) updates.guests = guestSnap.docs.map((d) => normalizeDoc<GuestProfile>(d.data()));

        if (isStaff) {
          const [logSnap, ordSnap] = await Promise.all([
            getDocs(query(collection(db, 'activityLogs'), limit(100))),
            getDocs(query(collection(db, 'restaurantOrders'), limit(100))),
          ]);
          if (!logSnap.empty) updates.activityLogs = logSnap.docs.map((d) => normalizeDoc<ActivityLog>(d.data()));
          if (!ordSnap.empty) updates.restaurantOrders = ordSnap.docs.map((d) => normalizeDoc<RestaurantOrder>(d.data()));
        }
      }

      if (Object.keys(updates).length > 0) {
        commitStore((prev) => ({ ...prev, ...updates }));
        setCloudSynced(true);
      }
    } catch (err) {
      // Do not break demo mode on read failures when Firestore is unseeded
      console.warn('Cloud sync skipped or incomplete:', err);
    } finally {
      setLoading(false);
    }
  }, [authMode, commitStore, isStaff, user]);

  useEffect(() => {
    if (!authReady) return;
    if (isFirebaseConfigured) {
      testConnection().then((ok) => {
        if (ok && authMode === 'firebase') {
          refreshFromCloud();
        }
      });
    }
  }, [authMode, authReady, refreshFromCloud]);

  const syncDemoCatalogToCloud = async () => {
    if (!db || authMode !== 'firebase' || !user || user.role !== 'super_admin') {
      throw new Error('Sign in as a Firebase Super Admin to seed Cloud Firestore.');
    }
    const firestore = db;
    const batch = writeBatch(firestore);
    const seed = buildInitialSeedStore();

    batch.set(doc(firestore, 'hotelSettings', seed.settings.id), {
      ...seed.settings,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    seed.categories.forEach((c) => {
      batch.set(doc(firestore, 'roomCategories', c.id), { ...c, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    });
    seed.rooms.forEach((r) => {
      batch.set(doc(firestore, 'rooms', r.id), { ...r, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    });
    seed.menuItems.forEach((m) => {
      batch.set(doc(firestore, 'restaurantMenu', m.id), { ...m, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    });
    seed.coupons.forEach((cpn) => {
      batch.set(doc(firestore, 'coupons', cpn.id), { ...cpn, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    });
    seed.reviews.forEach((rev) => {
      batch.set(doc(firestore, 'reviews', rev.id), { ...rev, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    });
    seed.staff.forEach((st) => {
      batch.set(doc(firestore, 'staff', st.id), { ...st, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    });
    await batch.commit();
    setCloudSynced(true);
    await appendActivityLog('CLOUD_SEED', 'hotelSettings', 'Synchronized luxury resort catalog to Cloud Firestore');
  };

  const createReservation = async (
    input: CreateReservationInput
  ): Promise<{ reservation: Reservation; invoice: Invoice }> => {
    const dateError = validateStayDates(input.checkIn, input.checkOut);
    if (dateError) throw new Error(dateError);

    const room = store.rooms.find((r) => r.id === input.roomId);
    if (!room) throw new Error('Selected room could not be found.');
    if (room.status === 'maintenance') {
      throw new Error(`Room ${room.roomNumber} is currently under maintenance.`);
    }

    const totalGuests = input.adults + input.children;
    if (totalGuests > room.maxGuests) {
      throw new Error(`Selected room accommodates up to ${room.maxGuests} guests.`);
    }

    const available = isRoomAvailableForDates(
      room,
      input.checkIn,
      input.checkOut,
      store.availabilityBlocks,
      store.reservations
    );
    if (!available) {
      throw new Error(
        `Room ${room.roomNumber} already has an overlapping booking for ${input.checkIn} to ${input.checkOut}.`
      );
    }

    const nights = calculateNights(input.checkIn, input.checkOut);
    const baseSubtotal = roundCurrency(room.pricePerNight * nights);
    let discountAmount = 0;
    let appliedCoupon: Coupon | undefined;

    if (input.couponCode?.trim()) {
      const couponCheck = validateCouponCode(input.couponCode, baseSubtotal, store.coupons);
      if (!couponCheck.valid) {
        throw new Error(couponCheck.message);
      }
      discountAmount = couponCheck.discountAmount;
      appliedCoupon = couponCheck.coupon;
    }

    const pricing = calculateBookingPricing({
      pricePerNight: room.pricePerNight,
      nights,
      settings: store.settings,
      discountAmount,
    });

    const nowIso = new Date().toISOString();
    const resId = `res_${Date.now()}`;
    const invId = `inv_${Date.now()}`;
    const itemId = `item_${Date.now()}`;
    const blkId = `blk_${resId}`;
    const bookingRef = generateBookingReference();
    const invoiceNum = `${store.settings.invoicePrefix}${new Date().getFullYear()}-${String(
      store.invoices.length + 105
    ).padStart(4, '0')}`;
    const category = store.categories.find((c) => c.id === room.categoryId);

    const existingGuest = store.guests.find(
      (g) => g.email.toLowerCase() === input.email.trim().toLowerCase()
    );
    const guestId = existingGuest?.id || `guest_${Date.now()}`;
    const guestName = `${input.firstName.trim()} ${input.lastName.trim()}`;

    const guestRecord: GuestProfile = existingGuest
      ? {
          ...existingGuest,
          firstName: input.firstName.trim(),
          lastName: input.lastName.trim(),
          phone: input.phone.trim(),
          address: input.address?.trim() || existingGuest.address,
          updatedAt: nowIso,
        }
      : {
          id: guestId,
          userId: user?.id,
          firstName: input.firstName.trim(),
          lastName: input.lastName.trim(),
          email: input.email.trim(),
          phone: input.phone.trim(),
          address: input.address?.trim() || '',
          vipTier: 'standard',
          isDemo: authMode === 'demo',
          createdAt: nowIso,
          updatedAt: nowIso,
        };

    const status: ReservationStatus = input.initialStatus || 'confirmed';
    const reservation: Reservation = {
      id: resId,
      bookingRef,
      userId: user?.id,
      guestId,
      guestName,
      guestEmail: input.email.trim(),
      guestPhone: input.phone.trim(),
      roomId: room.id,
      roomNumber: room.roomNumber,
      roomTitle: room.title,
      categoryName: category?.name || 'Luxury Suite',
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      nights,
      adults: input.adults,
      children: input.children,
      status,
      source: input.source || 'website',
      specialRequests: input.specialRequests?.trim() || '',
      couponCode: appliedCoupon?.code,
      subtotal: pricing.roomSubtotal,
      discountAmount: pricing.discountAmount,
      taxAmount: pricing.taxAmount,
      resortFee: pricing.resortFee,
      grandTotal: pricing.grandTotal,
      invoiceId: invId,
      statusHistory: [
        {
          status,
          changedAt: nowIso,
          changedBy: user?.displayName || guestName,
        },
      ],
      isDemo: authMode === 'demo',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const simulatePaid = Boolean(input.simulateInitialPayment && authMode === 'demo');
    const amountPaid = simulatePaid ? pricing.grandTotal : 0;
    const balanceDue = roundCurrency(pricing.grandTotal - amountPaid);

    const invoice: Invoice = {
      id: invId,
      invoiceNumber: invoiceNum,
      reservationId: resId,
      bookingRef,
      userId: user?.id,
      guestName,
      guestEmail: input.email.trim(),
      guestPhone: input.phone.trim(),
      guestAddress: input.address?.trim() || '',
      roomNumber: room.roomNumber,
      roomCategory: category?.name || 'Luxury Suite',
      bedType: room.bedType,
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      dueDate: input.checkOut,
      nights,
      guestsCount: input.adults + input.children,
      subtotal: pricing.roomSubtotal,
      discountAmount: pricing.discountAmount,
      taxRate: pricing.taxRatePercent,
      taxAmount: pricing.taxAmount,
      resortFee: pricing.resortFee,
      additionalCharges: 0,
      grandTotal: pricing.grandTotal,
      amountPaid,
      balanceDue,
      paymentStatus: simulatePaid ? 'paid' : 'unpaid',
      isDemo: authMode === 'demo',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const invoiceItem: InvoiceItem = {
      id: itemId,
      invoiceId: invId,
      userId: user?.id,
      category: 'room',
      description: `${room.title} (Room ${room.roomNumber})`,
      quantity: nights,
      unitPrice: room.pricePerNight,
      total: pricing.roomSubtotal,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const availBlock: AvailabilityBlock = {
      id: blkId,
      roomId: room.id,
      reservationId: resId,
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      active: !['cancelled', 'checked_out', 'no_show'].includes(status),
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    let demoPayment: Payment | null = null;
    if (simulatePaid) {
      demoPayment = {
        id: `pay_${Date.now()}`,
        receiptNumber: `${store.settings.receiptPrefix}${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`,
        reservationId: resId,
        invoiceId: invId,
        userId: user?.id,
        guestName,
        amount: pricing.grandTotal,
        type: 'payment',
        method: input.paymentMethod || 'online',
        transactionRef: `DEMO-PAY-${Date.now().toString().slice(-6)}`,
        status: 'recorded',
        notes: 'Simulated online booking settlement (Demo Mode).',
        recordedBy: 'Demo Checkout',
        isDemo: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
    }

    // Atomic Firestore transaction if live Firebase user is authenticated
    if (authMode === 'firebase' && db && user) {
      try {
        await runTransaction(db, async (tx) => {
          const blocksSnap = await getDocs(
            query(
              collection(db!, 'availabilityBlocks'),
              where('roomId', '==', room.id),
              where('active', '==', true),
              limit(100)
            )
          );
          for (const bDoc of blocksSnap.docs) {
            const bData = bDoc.data() as AvailabilityBlock;
            if (input.checkIn < bData.checkOut && input.checkOut > bData.checkIn) {
              throw new Error(`Room ${room.roomNumber} was just booked for overlapping dates.`);
            }
          }

          tx.set(doc(db!, 'guests', guestRecord.id), {
            ...guestRecord,
            userId: user.id,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          tx.set(doc(db!, 'reservations', resId), {
            ...reservation,
            userId: user.id,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          tx.set(doc(db!, 'availabilityBlocks', blkId), {
            ...availBlock,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          tx.set(doc(db!, 'invoices', invId), {
            ...invoice,
            userId: user.id,
            amountPaid: 0,
            balanceDue: pricing.grandTotal,
            paymentStatus: 'unpaid',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          tx.set(doc(db!, 'invoiceItems', itemId), {
            ...invoiceItem,
            userId: user.id,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `reservations/${resId}`);
      }
    }

    commitStore((prev) => ({
      ...prev,
      guests: existingGuest
        ? prev.guests.map((g) => (g.id === guestRecord.id ? guestRecord : g))
        : [guestRecord, ...prev.guests],
      reservations: [reservation, ...prev.reservations],
      availabilityBlocks: [availBlock, ...prev.availabilityBlocks],
      invoices: [invoice, ...prev.invoices],
      invoiceItems: [invoiceItem, ...prev.invoiceItems],
      payments: demoPayment ? [demoPayment, ...prev.payments] : prev.payments,
      coupons: appliedCoupon
        ? prev.coupons.map((c) =>
            c.id === appliedCoupon!.id ? { ...c, usageCount: c.usageCount + 1 } : c
          )
        : prev.coupons,
    }));

    await appendActivityLog(
      'RESERVATION_CREATED',
      'reservation',
      `Created booking ${bookingRef} for ${guestName} (Room ${room.roomNumber})`,
      resId
    );

    return { reservation, invoice };
  };

  const updateReservationStatus = async (
    reservationId: string,
    status: ReservationStatus,
    note?: string
  ) => {
    const target = store.reservations.find((r) => r.id === reservationId);
    if (!target) throw new Error('Reservation not found.');

    const nowIso = new Date().toISOString();
    const blockActive = !['cancelled', 'checked_out', 'no_show'].includes(status);
    const nextRoomStatus =
      status === 'checked_in'
        ? 'occupied'
        : ['checked_out', 'cancelled', 'no_show'].includes(status)
        ? 'available'
        : undefined;

    if (authMode === 'firebase' && db && user) {
      try {
        await updateDoc(doc(db, 'reservations', reservationId), {
          status,
          updatedAt: serverTimestamp(),
        });
        const blkId = `blk_${reservationId}`;
        await updateDoc(doc(db, 'availabilityBlocks', blkId), {
          active: blockActive,
          updatedAt: serverTimestamp(),
        }).catch(() => undefined);
        if (nextRoomStatus && isStaff) {
          await updateDoc(doc(db, 'rooms', target.roomId), {
            status: nextRoomStatus,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `reservations/${reservationId}`);
      }
    }

    commitStore((prev) => ({
      ...prev,
      reservations: prev.reservations.map((r) =>
        r.id === reservationId
          ? {
              ...r,
              status,
              statusHistory: [
                ...(r.statusHistory || []),
                { status, changedAt: nowIso, changedBy: user?.displayName || 'System', note },
              ],
              updatedAt: nowIso,
            }
          : r
      ),
      availabilityBlocks: prev.availabilityBlocks.map((b) =>
        b.reservationId === reservationId ? { ...b, active: blockActive, updatedAt: nowIso } : b
      ),
      rooms: nextRoomStatus
        ? prev.rooms.map((rm) =>
            rm.id === target.roomId && rm.status !== 'maintenance'
              ? { ...rm, status: nextRoomStatus, updatedAt: nowIso }
              : rm
          )
        : prev.rooms,
    }));

    await appendActivityLog(
      'STATUS_CHANGE',
      'reservation',
      `Updated ${target.bookingRef} status to ${status}`,
      reservationId
    );
  };

  const updateReservationDetails = async (
    reservationId: string,
    updates: Partial<Pick<Reservation, 'checkIn' | 'checkOut' | 'adults' | 'children' | 'specialRequests' | 'internalNotes'>>
  ) => {
    const target = store.reservations.find((r) => r.id === reservationId);
    if (!target) throw new Error('Reservation not found.');

    const checkIn = updates.checkIn ?? target.checkIn;
    const checkOut = updates.checkOut ?? target.checkOut;
    const room = store.rooms.find((rm) => rm.id === target.roomId);
    if (room && (updates.checkIn || updates.checkOut)) {
      const err = validateStayDates(checkIn, checkOut);
      if (err) throw new Error(err);
      const ok = isRoomAvailableForDates(
        room,
        checkIn,
        checkOut,
        store.availabilityBlocks,
        store.reservations,
        reservationId
      );
      if (!ok) throw new Error(`Room ${room.roomNumber} is unavailable for the updated dates.`);
    }

    const nights = calculateNights(checkIn, checkOut) || target.nights;
    const pricing = room
      ? calculateBookingPricing({
          pricePerNight: room.pricePerNight,
          nights,
          settings: store.settings,
          discountAmount: target.discountAmount,
        })
      : null;

    const nowIso = new Date().toISOString();
    commitStore((prev) => ({
      ...prev,
      reservations: prev.reservations.map((r) =>
        r.id === reservationId
          ? {
              ...r,
              ...updates,
              checkIn,
              checkOut,
              nights,
              subtotal: pricing ? pricing.roomSubtotal : r.subtotal,
              taxAmount: pricing ? pricing.taxAmount : r.taxAmount,
              resortFee: pricing ? pricing.resortFee : r.resortFee,
              grandTotal: pricing ? pricing.grandTotal : r.grandTotal,
              updatedAt: nowIso,
            }
          : r
      ),
      availabilityBlocks: prev.availabilityBlocks.map((b) =>
        b.reservationId === reservationId ? { ...b, checkIn, checkOut, updatedAt: nowIso } : b
      ),
    }));

    await appendActivityLog(
      'RESERVATION_UPDATED',
      'reservation',
      `Edited reservation ${target.bookingRef}`,
      reservationId
    );
  };

  const recordPayment = async (params: {
    invoiceId: string;
    amount: number;
    method: PaymentMethod;
    type: 'payment' | 'refund';
    transactionRef?: string;
    notes?: string;
  }): Promise<Payment> => {
    const invoice = store.invoices.find((inv) => inv.id === params.invoiceId);
    if (!invoice) throw new Error('Invoice not found.');
    if (params.amount <= 0) throw new Error('Payment amount must be greater than zero.');

    const nowIso = new Date().toISOString();
    const payId = `pay_${Date.now()}`;
    const receiptNumber = `${store.settings.receiptPrefix}${new Date().getFullYear()}-${Math.floor(
      100 + Math.random() * 899
    )}`;

    const payment: Payment = {
      id: payId,
      receiptNumber,
      reservationId: invoice.reservationId,
      invoiceId: invoice.id,
      userId: invoice.userId,
      guestName: invoice.guestName,
      amount: roundCurrency(params.amount),
      type: params.type,
      method: params.method,
      transactionRef: params.transactionRef?.trim() || `DEMO-REF-${Date.now().toString().slice(-6)}`,
      status: params.type === 'refund' ? 'refunded' : 'recorded',
      notes: params.notes?.trim() || (authMode === 'demo' ? 'Simulated demonstration transaction.' : ''),
      recordedBy: user?.displayName || 'Staff',
      isDemo: authMode === 'demo',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const delta = params.type === 'refund' ? -params.amount : params.amount;
    const nextPaid = roundCurrency(Math.max(0, invoice.amountPaid + delta));
    const nextBalance = roundCurrency(Math.max(0, invoice.grandTotal - nextPaid));
    const nextStatus =
      params.type === 'refund' && nextPaid === 0
        ? 'refunded'
        : nextBalance <= 0.01
        ? 'paid'
        : nextPaid > 0
        ? 'partial'
        : 'unpaid';

    if (authMode === 'firebase' && db && isStaff) {
      try {
        await setDoc(doc(db, 'payments', payId), {
          ...payment,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'invoices', invoice.id), {
          amountPaid: nextPaid,
          balanceDue: nextBalance,
          paymentStatus: nextStatus,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `payments/${payId}`);
      }
    }

    commitStore((prev) => ({
      ...prev,
      payments: [payment, ...prev.payments],
      invoices: prev.invoices.map((inv) =>
        inv.id === invoice.id
          ? {
              ...inv,
              amountPaid: nextPaid,
              balanceDue: nextBalance,
              paymentStatus: nextStatus,
              updatedAt: nowIso,
            }
          : inv
      ),
    }));

    await appendActivityLog(
      params.type === 'refund' ? 'REFUND_RECORDED' : 'PAYMENT_RECORDED',
      'payment',
      `Recorded ${params.type} of $${params.amount.toFixed(2)} for ${invoice.invoiceNumber}`,
      payId
    );

    return payment;
  };

  const addExtraChargeToInvoice = async (params: {
    invoiceId: string;
    category: 'extra_service' | 'restaurant' | 'additional_fee';
    description: string;
    quantity: number;
    unitPrice: number;
  }) => {
    const invoice = store.invoices.find((inv) => inv.id === params.invoiceId);
    if (!invoice) throw new Error('Invoice not found.');
    const nowIso = new Date().toISOString();
    const lineTotal = roundCurrency(params.quantity * params.unitPrice);
    const nextAdditional = roundCurrency(invoice.additionalCharges + lineTotal);
    const taxable = roundCurrency(Math.max(0, invoice.subtotal + nextAdditional - invoice.discountAmount));
    const nextTax = roundCurrency((taxable * invoice.taxRate) / 100);
    const nextGrand = roundCurrency(taxable + nextTax + invoice.resortFee);
    const nextBalance = roundCurrency(Math.max(0, nextGrand - invoice.amountPaid));
    const nextStatus =
      nextBalance <= 0.01 ? 'paid' : invoice.amountPaid > 0 ? 'partial' : 'unpaid';

    const newItem: InvoiceItem = {
      id: `item_${Date.now()}`,
      invoiceId: invoice.id,
      userId: invoice.userId,
      category: params.category,
      description: params.description,
      quantity: params.quantity,
      unitPrice: params.unitPrice,
      total: lineTotal,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    commitStore((prev) => ({
      ...prev,
      invoiceItems: [...prev.invoiceItems, newItem],
      invoices: prev.invoices.map((inv) =>
        inv.id === invoice.id
          ? {
              ...inv,
              additionalCharges: nextAdditional,
              taxAmount: nextTax,
              grandTotal: nextGrand,
              balanceDue: nextBalance,
              paymentStatus: nextStatus,
              updatedAt: nowIso,
            }
          : inv
      ),
    }));

    await appendActivityLog(
      'FOLIO_CHARGE_ADDED',
      'invoice',
      `Added ${params.description} ($${lineTotal.toFixed(2)}) to ${invoice.invoiceNumber}`,
      invoice.id
    );
  };

  const saveRoom = async (roomInput: Omit<Room, 'createdAt' | 'updatedAt'> & { createdAt?: string }) => {
    const nowIso = new Date().toISOString();
    const record: Room = {
      ...roomInput,
      createdAt: roomInput.createdAt || nowIso,
      updatedAt: nowIso,
    };

    if (authMode === 'firebase' && db && isStaff) {
      try {
        await setDoc(doc(db, 'rooms', record.id), {
          ...record,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `rooms/${record.id}`);
      }
    }

    commitStore((prev) => {
      const exists = prev.rooms.some((r) => r.id === record.id);
      return {
        ...prev,
        rooms: exists ? prev.rooms.map((r) => (r.id === record.id ? record : r)) : [record, ...prev.rooms],
      };
    });

    await appendActivityLog('ROOM_SAVED', 'room', `Saved Room ${record.roomNumber} (${record.title})`, record.id);
  };

  const deleteRoom = async (roomId: string) => {
    const hasActiveBookings = store.reservations.some(
      (r) => r.roomId === roomId && !['cancelled', 'checked_out', 'no_show'].includes(r.status)
    );
    if (hasActiveBookings) {
      throw new Error('Cannot delete a room with active or upcoming reservations.');
    }

    if (authMode === 'firebase' && db && isStaff) {
      try {
        await deleteDoc(doc(db, 'rooms', roomId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `rooms/${roomId}`);
      }
    }

    commitStore((prev) => ({
      ...prev,
      rooms: prev.rooms.filter((r) => r.id !== roomId),
    }));

    await appendActivityLog('ROOM_DELETED', 'room', `Deleted room ${roomId}`, roomId);
  };

  const saveCategory = async (
    catInput: Omit<RoomCategory, 'createdAt' | 'updatedAt'> & { createdAt?: string }
  ) => {
    const nowIso = new Date().toISOString();
    const record: RoomCategory = {
      ...catInput,
      createdAt: catInput.createdAt || nowIso,
      updatedAt: nowIso,
    };
    commitStore((prev) => {
      const exists = prev.categories.some((c) => c.id === record.id);
      return {
        ...prev,
        categories: exists
          ? prev.categories.map((c) => (c.id === record.id ? record : c))
          : [...prev.categories, record],
      };
    });
    await appendActivityLog('CATEGORY_SAVED', 'roomCategory', `Saved category ${record.name}`, record.id);
  };

  const updateGuestProfile = async (guestId: string, updates: Partial<GuestProfile>) => {
    const nowIso = new Date().toISOString();
    commitStore((prev) => ({
      ...prev,
      guests: prev.guests.map((g) => (g.id === guestId ? { ...g, ...updates, updatedAt: nowIso } : g)),
    }));
    await appendActivityLog('GUEST_UPDATED', 'guest', `Updated guest profile ${guestId}`, guestId);
  };

  const saveMenuItem = async (
    itemInput: Omit<RestaurantMenuItem, 'createdAt' | 'updatedAt'> & { createdAt?: string }
  ) => {
    const nowIso = new Date().toISOString();
    const record: RestaurantMenuItem = {
      ...itemInput,
      createdAt: itemInput.createdAt || nowIso,
      updatedAt: nowIso,
    };
    commitStore((prev) => {
      const exists = prev.menuItems.some((m) => m.id === record.id);
      return {
        ...prev,
        menuItems: exists
          ? prev.menuItems.map((m) => (m.id === record.id ? record : m))
          : [record, ...prev.menuItems],
      };
    });
    await appendActivityLog('MENU_UPDATED', 'restaurantMenu', `Updated menu item ${record.name}`, record.id);
  };

  const deleteMenuItem = async (itemId: string) => {
    commitStore((prev) => ({
      ...prev,
      menuItems: prev.menuItems.filter((m) => m.id !== itemId),
    }));
    await appendActivityLog('MENU_DELETED', 'restaurantMenu', `Removed menu item ${itemId}`, itemId);
  };

  const createRestaurantOrder = async (
    orderInput: Omit<RestaurantOrder, 'id' | 'orderNumber' | 'createdAt' | 'updatedAt'>
  ): Promise<RestaurantOrder> => {
    const nowIso = new Date().toISOString();
    const order: RestaurantOrder = {
      ...orderInput,
      id: `ord_${Date.now()}`,
      orderNumber: `DIN-GH-${Math.floor(100 + Math.random() * 899)}`,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    commitStore((prev) => ({
      ...prev,
      restaurantOrders: [order, ...prev.restaurantOrders],
    }));
    await appendActivityLog(
      'RESTAURANT_ORDER',
      'restaurantOrder',
      `Created ${order.orderType} ${order.orderNumber} for ${order.guestName}`,
      order.id
    );
    return order;
  };

  const updateRestaurantOrderStatus = async (orderId: string, status: RestaurantOrder['status']) => {
    const nowIso = new Date().toISOString();
    commitStore((prev) => ({
      ...prev,
      restaurantOrders: prev.restaurantOrders.map((o) =>
        o.id === orderId ? { ...o, status, updatedAt: nowIso } : o
      ),
    }));
    await appendActivityLog('ORDER_STATUS', 'restaurantOrder', `Set dining order ${orderId} to ${status}`, orderId);
  };

  const saveCoupon = async (couponInput: Omit<Coupon, 'createdAt' | 'updatedAt'> & { createdAt?: string }) => {
    const nowIso = new Date().toISOString();
    const record: Coupon = {
      ...couponInput,
      code: couponInput.code.trim().toUpperCase(),
      createdAt: couponInput.createdAt || nowIso,
      updatedAt: nowIso,
    };
    commitStore((prev) => {
      const exists = prev.coupons.some((c) => c.id === record.id);
      return {
        ...prev,
        coupons: exists ? prev.coupons.map((c) => (c.id === record.id ? record : c)) : [record, ...prev.coupons],
      };
    });
    await appendActivityLog('COUPON_SAVED', 'coupon', `Saved coupon ${record.code}`, record.id);
  };

  const updateReview = async (reviewId: string, approved: boolean) => {
    const nowIso = new Date().toISOString();
    commitStore((prev) => ({
      ...prev,
      reviews: prev.reviews.map((r) => (r.id === reviewId ? { ...r, approved, updatedAt: nowIso } : r)),
    }));
    await appendActivityLog('REVIEW_MODERATED', 'review', `Set review ${reviewId} approved=${approved}`, reviewId);
  };

  const submitReview = async (reviewInput: Omit<Review, 'id' | 'approved' | 'createdAt' | 'updatedAt'>) => {
    const nowIso = new Date().toISOString();
    const record: Review = {
      ...reviewInput,
      id: `rev_${Date.now()}`,
      approved: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    commitStore((prev) => ({
      ...prev,
      reviews: [record, ...prev.reviews],
    }));
  };

  const saveStaffMember = async (
    memberInput: Omit<StaffMember, 'createdAt' | 'updatedAt'> & { createdAt?: string }
  ) => {
    const nowIso = new Date().toISOString();
    const record: StaffMember = {
      ...memberInput,
      createdAt: memberInput.createdAt || nowIso,
      updatedAt: nowIso,
    };
    commitStore((prev) => {
      const exists = prev.staff.some((s) => s.id === record.id);
      return {
        ...prev,
        staff: exists ? prev.staff.map((s) => (s.id === record.id ? record : s)) : [...prev.staff, record],
      };
    });
    await appendActivityLog('STAFF_SAVED', 'staff', `Updated staff member ${record.fullName}`, record.id);
  };

  const updateSettings = async (updates: Partial<HotelSettings>) => {
    const nowIso = new Date().toISOString();
    const nextSettings: HotelSettings = { ...store.settings, ...updates, updatedAt: nowIso };
    if (authMode === 'firebase' && db && isStaff) {
      try {
        await setDoc(doc(db, 'hotelSettings', nextSettings.id), {
          ...nextSettings,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `hotelSettings/${nextSettings.id}`);
      }
    }
    commitStore((prev) => ({ ...prev, settings: nextSettings }));
    await appendActivityLog('SETTINGS_UPDATED', 'hotelSettings', 'Updated hotel settings & configuration');
  };

  const subscribeNewsletter = (email: string) => {
    const clean = email.trim().toLowerCase();
    commitStore((prev) => ({
      ...prev,
      newsletterEmails: prev.newsletterEmails.includes(clean)
        ? prev.newsletterEmails
        : [clean, ...prev.newsletterEmails],
    }));
  };

  const submitContactInquiry = (inquiry: Omit<ContactInquiry, 'id' | 'createdAt'>): ContactInquiry => {
    const record: ContactInquiry = {
      ...inquiry,
      id: `inq_${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    commitStore((prev) => ({
      ...prev,
      contactInquiries: [record, ...prev.contactInquiries],
    }));
    return record;
  };

  const resetDemoData = () => {
    const seed = buildInitialSeedStore();
    saveStore(seed);
    setStore(seed);
  };

  return (
    <HotelDataContext.Provider
      value={{
        ...store,
        loading,
        cloudSynced,
        syncDemoCatalogToCloud,
        refreshFromCloud,
        createReservation,
        updateReservationStatus,
        updateReservationDetails,
        recordPayment,
        addExtraChargeToInvoice,
        saveRoom,
        deleteRoom,
        saveCategory,
        updateGuestProfile,
        saveMenuItem,
        deleteMenuItem,
        createRestaurantOrder,
        updateRestaurantOrderStatus,
        saveCoupon,
        updateReview,
        submitReview,
        saveStaffMember,
        updateSettings,
        subscribeNewsletter,
        submitContactInquiry,
        resetDemoData,
      }}
    >
      {children}
    </HotelDataContext.Provider>
  );
};

export function useHotelData(): HotelDataContextValue {
  const ctx = useContext(HotelDataContext);
  if (!ctx) throw new Error('useHotelData must be used within HotelDataProvider');
  return ctx;
}
