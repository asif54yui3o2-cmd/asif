import React, { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { CheckCircle2, Clock, Printer, UtensilsCrossed } from 'lucide-react';
import { HotelImage } from '../components/HotelImage';
import { PublicLayout } from '../components/PublicLayout';
import { useAuth } from '../context/AuthContext';
import { useHotelData } from '../context/HotelDataContext';
import { useToast } from '../context/ToastContext';
import { formatUsd } from '../lib/bookingEngine';
import { downloadRestaurantOrderReceiptPdf } from '../lib/pdfGenerator';
import { HOTEL_IMAGES, RestaurantOrder } from '../types/hotel';

interface TableBookingForm {
  orderType: 'table_reservation' | 'room_service';
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  roomNumber?: string;
  date: string;
  time: string;
  partySize: number;
  notes?: string;
}

const MENU_CATEGORIES = [
  'All',
  'Appetizers',
  'Coastal Mains',
  'Cellar & Cocktails',
  'Desserts',
  'Breakfast',
] as const;

export const DiningPage: React.FC = () => {
  const { menuItems, settings, createRestaurantOrder } = useHotelData();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [selectedDishIds, setSelectedDishIds] = useState<Record<string, number>>({});
  const [confirmedOrder, setConfirmedOrder] = useState<RestaurantOrder | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<TableBookingForm>({
    defaultValues: {
      orderType: 'table_reservation',
      guestName: user?.displayName || '',
      guestEmail: user?.email || '',
      guestPhone: user?.phone || '',
      date: new Date().toISOString().slice(0, 10),
      time: '19:00',
      partySize: 2,
    },
  });

  const orderType = watch('orderType');

  const filteredMenu = useMemo(() => {
    return menuItems.filter((item) => {
      if (activeCategory !== 'All' && item.category !== activeCategory) return false;
      return true;
    });
  }, [activeCategory, menuItems]);

  const selectedItemsList = useMemo(() => {
    return Object.entries(selectedDishIds)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => {
        const dish = menuItems.find((m) => m.id === id);
        if (!dish) return null;
        return {
          menuItemId: dish.id,
          name: dish.name,
          quantity: qty,
          unitPrice: dish.price,
          total: dish.price * qty,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [menuItems, selectedDishIds]);

  const orderTotal = selectedItemsList.reduce((sum, item) => sum + item.total, 0);

  const adjustDish = (id: string, delta: number) => {
    setSelectedDishIds((prev) => {
      const next = Math.max(0, (prev[id] || 0) + delta);
      return { ...prev, [id]: next };
    });
  };

  const onSubmit = async (data: TableBookingForm) => {
    if (data.orderType === 'room_service' && selectedItemsList.length === 0) {
      showToast('Select Menu Items', 'Please add at least one dish for room service.', 'error');
      return;
    }
    const created = await createRestaurantOrder({
      orderType: data.orderType,
      userId: user?.id,
      guestName: data.guestName,
      guestEmail: data.guestEmail,
      guestPhone: data.guestPhone,
      roomNumber: data.roomNumber || undefined,
      tableOrTime: `${data.date} · ${data.time}`,
      partySize: Number(data.partySize),
      items: selectedItemsList,
      totalAmount: orderTotal,
      status: 'confirmed',
      notes: data.notes,
    });
    setConfirmedOrder(created);
    setSelectedDishIds({});
    showToast(
      data.orderType === 'table_reservation' ? 'Table Reserved' : 'Room Service Placed',
      `Reference ${created.orderNumber} confirmed.`
    );
    reset({
      ...data,
      notes: '',
    });
  };

  return (
    <PublicLayout>
      {/* Hero Banner */}
      <section className="relative h-[46vh] min-h-[340px] flex items-end bg-[#101B2D] overflow-hidden">
        <div className="absolute inset-0">
          <HotelImage
            src={HOTEL_IMAGES.dining}
            alt="Oceanis fine dining cliffside terrace"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#101B2D]/90 via-[#101B2D]/45 to-transparent" />
        </div>
        <div className="relative z-10 max-w-[1320px] w-full mx-auto px-6 py-12 text-white">
          <p className="text-xs uppercase tracking-[0.2em] text-[#C6A66B] font-semibold mb-2">
            Restaurant &amp; Cellar
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold">
            Oceanis at THE GRANDHAVEN
          </h1>
          <p className="mt-3 text-sm sm:text-base text-white/80 max-w-2xl">
            Coastal California tasting plates, oak-grilled prime cuts, and Monterey Bay harvests served with panoramic twilight ocean views.
          </p>
        </div>
      </section>

      <div className="max-w-[1320px] mx-auto px-6 py-14 space-y-14">
        {/* Hours Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6">
          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-[#C6A66B] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold">Coastal Breakfast</p>
              <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1] mt-0.5">
                Daily · 7:00 AM – 11:00 AM
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <UtensilsCrossed className="w-5 h-5 text-[#C6A66B] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold">Terrace Lunch &amp; Aperitif</p>
              <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1] mt-0.5">
                Daily · 12:00 PM – 4:30 PM
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <UtensilsCrossed className="w-5 h-5 text-[#C6A66B] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold">Dinner &amp; Sommelier Cellar</p>
              <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1] mt-0.5">
                Daily · 5:30 PM – 10:30 PM · 24h In-Suite Dining
              </p>
            </div>
          </div>
        </div>

        {/* Menu + Reservation Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Menu List */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              {MENU_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    activeCategory === cat
                      ? 'bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D]'
                      : 'bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 hover:border-[#C6A66B]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {filteredMenu.map((item) => {
                const qty = selectedDishIds[item.id] || 0;
                return (
                  <article
                    key={item.id}
                    className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#5C6470] dark:text-[#A0A6B1] mb-1.5">
                        <span>{item.category}</span>
                        {item.dietary && <span>{item.dietary}</span>}
                      </div>
                      <h2 className="font-display text-xl font-semibold">{item.name}</h2>
                      <p className="mt-2 text-xs text-[#5C6470] dark:text-[#A0A6B1] leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-[#101B2D]/10 dark:border-white/10 flex items-center justify-between gap-2">
                      <span className="font-mono-tabular text-base font-semibold">
                        {formatUsd(item.price)}
                      </span>
                      {item.available ? (
                        <div className="flex items-center gap-2">
                          {qty > 0 && (
                            <button
                              type="button"
                              onClick={() => adjustDish(item.id, -1)}
                              className="w-7 h-7 rounded-md border border-[#101B2D]/15 dark:border-white/15 text-xs font-semibold"
                            >
                              -
                            </button>
                          )}
                          {qty > 0 && <span className="font-mono-tabular text-xs font-semibold">{qty}</span>}
                          <button
                            type="button"
                            onClick={() => adjustDish(item.id, 1)}
                            className="px-3 py-1.5 rounded-lg border border-[#101B2D]/15 dark:border-white/15 text-xs font-medium hover:border-[#C6A66B]"
                          >
                            {qty > 0 ? '+ Add' : 'Add to Order'}
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-red-600 dark:text-red-400 font-medium">
                          Unavailable
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Table Reservation & Order Form */}
          <div className="lg:col-span-5">
            <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6 sm:p-7 space-y-5">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-[#9A7B3E] dark:text-[#C6A66B] font-semibold">
                  Reservations &amp; Room Service
                </p>
                <h2 className="font-display text-2xl font-semibold mt-1">
                  Reserve a Table or Order Dining
                </h2>
              </div>

              {confirmedOrder && (
                <div className="rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 p-4 text-xs space-y-2">
                  <div className="flex items-center gap-2 font-semibold text-emerald-800 dark:text-emerald-300">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Confirmed: {confirmedOrder.orderNumber}</span>
                  </div>
                  <p className="text-emerald-900/80 dark:text-emerald-200/80">
                    {confirmedOrder.guestName} · {confirmedOrder.tableOrTime} · Party of{' '}
                    {confirmedOrder.partySize}
                  </p>
                  {confirmedOrder.totalAmount > 0 && (
                    <button
                      type="button"
                      onClick={() => downloadRestaurantOrderReceiptPdf(confirmedOrder, settings)}
                      className="inline-flex items-center gap-1.5 font-semibold underline"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Download Dining Receipt PDF</span>
                    </button>
                  )}
                </div>
              )}

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D]">
                  <label className="cursor-pointer">
                    <input
                      type="radio"
                      value="table_reservation"
                      {...register('orderType')}
                      className="sr-only"
                    />
                    <span
                      className={`block text-center py-2 rounded-md text-xs font-medium transition-colors ${
                        orderType === 'table_reservation'
                          ? 'bg-white dark:bg-[#171A21] shadow-sm text-[#101B2D] dark:text-white'
                          : 'text-[#5C6470]'
                      }`}
                    >
                      Table Reservation
                    </span>
                  </label>
                  <label className="cursor-pointer">
                    <input
                      type="radio"
                      value="room_service"
                      {...register('orderType')}
                      className="sr-only"
                    />
                    <span
                      className={`block text-center py-2 rounded-md text-xs font-medium transition-colors ${
                        orderType === 'room_service'
                          ? 'bg-white dark:bg-[#171A21] shadow-sm text-[#101B2D] dark:text-white'
                          : 'text-[#5C6470]'
                      }`}
                    >
                      In-Suite Dining
                    </span>
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Guest Full Name *</label>
                  <input
                    {...register('guestName', { required: 'Name is required' })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#101B2D]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#101B2D] text-sm"
                    placeholder="Full name"
                  />
                  {errors.guestName && (
                    <p className="text-xs text-red-600 mt-1">{errors.guestName.message}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Email *</label>
                    <input
                      type="email"
                      {...register('guestEmail', { required: 'Email is required' })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#101B2D]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#101B2D] text-sm"
                      placeholder="guest@example.com"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Phone *</label>
                    <input
                      {...register('guestPhone', { required: 'Phone is required' })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#101B2D]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#101B2D] text-sm"
                      placeholder="+1 (555) 000-0000"
                    />
                  </div>
                </div>

                {orderType === 'room_service' && (
                  <div>
                    <label className="block text-xs font-semibold mb-1">Suite / Room Number *</label>
                    <input
                      {...register('roomNumber', {
                        required: orderType === 'room_service' ? 'Room number is required' : false,
                      })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#101B2D]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#101B2D] text-sm"
                      placeholder="e.g., 102"
                    />
                  </div>
                )}

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Date</label>
                    <input
                      type="date"
                      {...register('date', { required: true })}
                      className="w-full px-2.5 py-2.5 rounded-lg border border-[#101B2D]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#101B2D] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Time</label>
                    <input
                      type="time"
                      {...register('time', { required: true })}
                      className="w-full px-2.5 py-2.5 rounded-lg border border-[#101B2D]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#101B2D] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Guests</label>
                    <select
                      {...register('partySize')}
                      className="w-full px-2.5 py-2.5 rounded-lg border border-[#101B2D]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#101B2D] text-xs"
                    >
                      {[1, 2, 3, 4, 5, 6, 8].map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {selectedItemsList.length > 0 && (
                  <div className="rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] p-3.5 space-y-1.5 text-xs">
                    <p className="font-semibold uppercase tracking-wider text-[#9A7B3E] dark:text-[#C6A66B]">
                      Selected Dishes
                    </p>
                    {selectedItemsList.map((item) => (
                      <div key={item.menuItemId} className="flex justify-between">
                        <span>
                          {item.quantity}x {item.name}
                        </span>
                        <span className="font-mono-tabular">{formatUsd(item.total)}</span>
                      </div>
                    ))}
                    <div className="pt-2 border-t border-[#101B2D]/10 dark:border-white/10 flex justify-between font-semibold">
                      <span>Order Total</span>
                      <span className="font-mono-tabular">{formatUsd(orderTotal)}</span>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold mb-1">Dietary Notes / Requests</label>
                  <textarea
                    rows={2}
                    {...register('notes')}
                    className="w-full px-3.5 py-2 rounded-lg border border-[#101B2D]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#101B2D] text-sm"
                    placeholder="Allergies, window terrace preference, celebration note..."
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-[0.15em] hover:opacity-90 transition-opacity"
                >
                  {orderType === 'table_reservation' ? 'Confirm Table Reservation' : 'Place In-Suite Order'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
};
