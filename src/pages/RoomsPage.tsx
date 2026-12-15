import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { addDays, format } from 'date-fns';
import { Calendar, Search, SlidersHorizontal, Users } from 'lucide-react';
import { HotelImage } from '../components/HotelImage';
import { PublicLayout } from '../components/PublicLayout';
import { StatusLabel } from '../components/StatusLabel';
import { useHotelData } from '../context/HotelDataContext';
import {
  calculateNights,
  formatUsd,
  isRoomAvailableForDates,
  validateStayDates,
} from '../lib/bookingEngine';

export const RoomsPage: React.FC = () => {
  const { rooms, categories, availabilityBlocks, reservations } = useHotelData();
  const [searchParams] = useSearchParams();

  const [checkIn, setCheckIn] = useState(
    searchParams.get('checkIn') || format(addDays(new Date(), 1), 'yyyy-MM-dd')
  );
  const [checkOut, setCheckOut] = useState(
    searchParams.get('checkOut') || format(addDays(new Date(), 4), 'yyyy-MM-dd')
  );
  const [adults, setAdults] = useState(Number(searchParams.get('adults') || 2));
  const [children, setChildren] = useState(Number(searchParams.get('children') || 0));
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [bedFilter, setBedFilter] = useState<string>('all');
  const [maxPrice, setMaxPrice] = useState<number>(3000);
  const [onlyAvailable, setOnlyAvailable] = useState<boolean>(true);
  const [queryText, setQueryText] = useState<string>('');

  const dateError = useMemo(() => validateStayDates(checkIn, checkOut), [checkIn, checkOut]);
  const nights = useMemo(() => calculateNights(checkIn, checkOut) || 1, [checkIn, checkOut]);
  const totalGuests = adults + children;

  const bedTypes = useMemo(
    () => Array.from(new Set(rooms.map((r) => r.bedType))),
    [rooms]
  );

  const filteredRooms = useMemo(() => {
    return rooms.filter((room) => {
      if (categoryFilter !== 'all' && room.categoryId !== categoryFilter) return false;
      if (bedFilter !== 'all' && room.bedType !== bedFilter) return false;
      if (room.pricePerNight > maxPrice) return false;
      if (room.maxGuests < totalGuests) return false;
      if (queryText.trim()) {
        const q = queryText.trim().toLowerCase();
        if (
          !room.title.toLowerCase().includes(q) &&
          !room.description.toLowerCase().includes(q) &&
          !room.roomNumber.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      if (onlyAvailable && !dateError) {
        if (!isRoomAvailableForDates(room, checkIn, checkOut, availabilityBlocks, reservations)) {
          return false;
        }
      }
      return true;
    });
  }, [
    availabilityBlocks,
    bedFilter,
    categoryFilter,
    checkIn,
    checkOut,
    dateError,
    maxPrice,
    onlyAvailable,
    queryText,
    reservations,
    rooms,
    totalGuests,
  ]);

  const resetFilters = () => {
    setCategoryFilter('all');
    setBedFilter('all');
    setMaxPrice(3000);
    setAdults(2);
    setChildren(0);
    setOnlyAvailable(false);
    setQueryText('');
  };

  return (
    <PublicLayout>
      <div className="max-w-[1320px] mx-auto px-6 py-12">
        <div className="pb-8 border-b border-[#101B2D]/10 dark:border-white/10">
          <p className="text-xs uppercase tracking-[0.18em] text-[#9A7B3E] dark:text-[#C6A66B] font-semibold mb-2">
            Accommodations
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold">
            Rooms &amp; Coastal Suites
          </h1>
          <p className="mt-3 text-base text-[#5C6470] dark:text-[#A0A6B1] max-w-2xl">
            Six curated categories across twelve private residences, each with real-time date availability and transparent pricing.
          </p>
        </div>

        {/* Category Segmented Tabs */}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              categoryFilter === 'all'
                ? 'bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D]'
                : 'bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 hover:border-[#C6A66B]'
            }`}
          >
            All Categories ({rooms.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                categoryFilter === cat.id
                  ? 'bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D]'
                  : 'bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 hover:border-[#C6A66B]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Filter Bar */}
        <div className="mt-6 rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 items-end">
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
                className="w-full pl-9 pr-2.5 py-2 rounded-lg border border-[#101B2D]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#101B2D] text-xs"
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
                className="w-full pl-9 pr-2.5 py-2 rounded-lg border border-[#101B2D]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#101B2D] text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C6470] dark:text-[#A0A6B1] mb-1">
              Guests ({totalGuests})
            </label>
            <div className="grid grid-cols-2 gap-2">
              <select
                aria-label="Adults"
                value={adults}
                onChange={(e) => setAdults(Number(e.target.value))}
                className="px-2 py-2 rounded-lg border border-[#101B2D]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#101B2D] text-xs"
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n} Ad
                  </option>
                ))}
              </select>
              <select
                aria-label="Children"
                value={children}
                onChange={(e) => setChildren(Number(e.target.value))}
                className="px-2 py-2 rounded-lg border border-[#101B2D]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#101B2D] text-xs"
              >
                {[0, 1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {n} Ch
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C6470] dark:text-[#A0A6B1] mb-1">
              Bed Type
            </label>
            <select
              value={bedFilter}
              onChange={(e) => setBedFilter(e.target.value)}
              className="w-full px-2.5 py-2 rounded-lg border border-[#101B2D]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#101B2D] text-xs"
            >
              <option value="all">All Bed Types</option>
              {bedTypes.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C6470] dark:text-[#A0A6B1] mb-1">
              Max Rate: {formatUsd(maxPrice)}
            </label>
            <input
              type="range"
              min={450}
              max={3000}
              step={50}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-[#C6A66B]"
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8B9099] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search suite..."
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                className="w-full pl-8 pr-2.5 py-2 rounded-lg border border-[#101B2D]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#101B2D] text-xs"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(e) => setOnlyAvailable(e.target.checked)}
                className="accent-[#C6A66B]"
              />
              <span>Available dates only</span>
            </label>
          </div>
        </div>

        {dateError && (
          <div className="mt-4 rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-xs text-red-700 dark:text-red-300">
            {dateError}
          </div>
        )}

        {/* Results Count */}
        <div className="mt-6 flex items-center justify-between text-xs text-[#5C6470] dark:text-[#A0A6B1]">
          <p className="inline-flex items-center gap-2">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#C6A66B]" />
            <span>
              Showing <strong className="text-[#101B2D] dark:text-white">{filteredRooms.length}</strong> accommodations for{' '}
              <strong className="text-[#101B2D] dark:text-white">{nights}</strong> {nights === 1 ? 'night' : 'nights'}
            </span>
          </p>
          <button type="button" onClick={resetFilters} className="hover:underline text-[#9A7B3E] dark:text-[#C6A66B]">
            Reset Filters
          </button>
        </div>

        {/* Rooms Grid */}
        {filteredRooms.length === 0 ? (
          <div className="mt-8 rounded-xl border border-[#101B2D]/10 dark:border-white/10 bg-white dark:bg-[#171A21] p-12 text-center">
            <Users className="w-8 h-8 text-[#C6A66B] mx-auto mb-3" />
            <h2 className="font-display text-2xl font-semibold">No Matching Suites Found</h2>
            <p className="text-sm text-[#5C6470] dark:text-[#A0A6B1] mt-2 max-w-md mx-auto">
              Adjust your check-in dates, guest count, or maximum nightly rate to see additional coastal suites.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 px-5 py-2.5 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider"
            >
              Show All Accommodations
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredRooms.map((room) => {
              const cat = categories.find((c) => c.id === room.categoryId);
              const dateAvailable =
                !dateError &&
                isRoomAvailableForDates(room, checkIn, checkOut, availabilityBlocks, reservations);

              return (
                <article
                  key={room.id}
                  className="rounded-xl overflow-hidden bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 flex flex-col"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#101B2D]">
                    <HotelImage
                      src={room.images[0]}
                      alt={room.title}
                      className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-500"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-xs text-[#5C6470] dark:text-[#A0A6B1]">
                          Room {room.roomNumber} · {cat?.name || 'Suite'}
                        </span>
                        <StatusLabel
                          status={
                            room.status === 'maintenance'
                              ? 'maintenance'
                              : dateAvailable
                              ? 'available'
                              : 'occupied'
                          }
                        />
                      </div>
                      <h2 className="font-display text-2xl font-semibold">{room.title}</h2>
                      <p className="mt-2 text-xs text-[#5C6470] dark:text-[#A0A6B1]">
                        {room.sizeSqFt} sq ft · {room.bedType} · Max {room.maxGuests} Guests
                      </p>
                      <p className="mt-3 text-sm text-[#5C6470] dark:text-[#A0A6B1] leading-relaxed line-clamp-2">
                        {room.description}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-[#101B2D]/10 dark:border-white/10 flex items-center justify-between gap-3">
                      <div>
                        <span className="font-mono-tabular text-lg font-semibold">
                          {formatUsd(room.pricePerNight)}
                        </span>
                        <span className="text-xs text-[#5C6470] dark:text-[#A0A6B1]"> / night</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Link
                          to={`/rooms/${room.id}?checkIn=${checkIn}&checkOut=${checkOut}&adults=${adults}&children=${children}`}
                          className="px-3 py-2 rounded-lg border border-[#101B2D]/15 dark:border-white/15 text-xs font-medium hover:border-[#C6A66B] transition-colors whitespace-nowrap"
                        >
                          View Details
                        </Link>
                        {dateAvailable ? (
                          <Link
                            to={`/book?roomId=${room.id}&checkIn=${checkIn}&checkOut=${checkOut}&adults=${adults}&children=${children}`}
                            className="px-3.5 py-2 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
                          >
                            Book Now
                          </Link>
                        ) : (
                          <Link
                            to={`/rooms/${room.id}`}
                            className="px-3.5 py-2 rounded-lg bg-[#101B2D]/10 dark:bg-white/10 text-xs font-medium whitespace-nowrap"
                          >
                            Check Dates
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </PublicLayout>
  );
};
