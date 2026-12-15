import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { addDays, format } from 'date-fns';
import {
  ArrowRight,
  Calendar,
  MapPin,
  Moon,
  Sparkles,
  Star,
  Sun,
  Users,
} from 'lucide-react';
import { HotelImage } from '../components/HotelImage';
import { PublicLayout } from '../components/PublicLayout';
import { useHotelData } from '../context/HotelDataContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { formatUsd, validateStayDates } from '../lib/bookingEngine';
import { HOTEL_IMAGES } from '../types/hotel';

export const HomePage: React.FC = () => {
  const { settings, rooms, categories, menuItems, reviews, coupons } = useHotelData();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [checkIn, setCheckIn] = useState(format(addDays(new Date(), 1), 'yyyy-MM-dd'));
  const [checkOut, setCheckOut] = useState(format(addDays(new Date(), 4), 'yyyy-MM-dd'));
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);

  const featuredRooms = rooms.filter((r) => r.featured).slice(0, 4);
  const activeCoupons = coupons.filter((c) => c.active).slice(0, 3);
  const approvedReviews = reviews.filter((r) => r.approved).slice(0, 3);
  const highlightDishes = menuItems.filter((m) => m.available).slice(0, 4);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateStayDates(checkIn, checkOut);
    if (err) {
      showToast('Check Dates', err, 'error');
      return;
    }
    navigate(
      `/rooms?checkIn=${encodeURIComponent(checkIn)}&checkOut=${encodeURIComponent(
        checkOut
      )}&adults=${adults}&children=${children}`
    );
  };

  return (
    <PublicLayout>
      {/* Full-Screen Luxury Hero */}
      <section className="relative min-h-[78vh] flex items-end overflow-hidden bg-[#101B2D]">
        <div className="absolute inset-0">
          <HotelImage
            src={HOTEL_IMAGES.hero}
            alt="THE GRANDHAVEN cliffside coastal estate in Big Sur at golden hour"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#101B2D]/90 via-[#101B2D]/45 to-[#101B2D]/25" />
        </div>

        <div className="relative z-10 max-w-[1320px] w-full mx-auto px-6 py-16 lg:py-24 flex flex-col lg:flex-row lg:items-end justify-between gap-10">
          <div className="max-w-2xl text-white">
            <p className="text-xs uppercase tracking-[0.22em] text-[#C6A66B] font-semibold mb-4">
              Big Sur, Coastal California · Portfolio Demonstration
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.08] text-balance">
              {settings.heroHeadline}
            </h1>
            <p className="mt-5 text-base sm:text-lg text-white/85 leading-relaxed max-w-xl">
              {settings.heroSubheading}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/book"
                className="px-7 py-3.5 rounded-lg bg-[#C6A66B] text-[#101B2D] text-xs font-semibold uppercase tracking-[0.16em] hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                Book Your Stay
              </Link>
              <Link
                to="/rooms"
                className="px-7 py-3.5 rounded-lg border border-white/35 text-white text-xs font-semibold uppercase tracking-[0.16em] hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                Explore Rooms
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-3 self-start lg:self-end">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white/10 backdrop-blur-md border border-white/20 text-white text-xs font-medium hover:bg-white/20 transition-colors whitespace-nowrap"
            >
              {theme === 'light' ? <Moon className="w-3.5 h-3.5 text-[#C6A66B]" /> : <Sun className="w-3.5 h-3.5 text-[#C6A66B]" />}
              <span>{theme === 'light' ? 'Dark Mode' : 'Light Mode'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Availability Search Bar */}
      <section className="relative z-20 -mt-8 px-6">
        <form
          onSubmit={handleSearch}
          className="max-w-[1160px] mx-auto rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 shadow-xl p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end"
        >
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C6470] dark:text-[#A0A6B1] mb-1.5">
              Check-In
            </label>
            <div className="relative">
              <Calendar className="w-4 h-4 text-[#C6A66B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="date"
                value={checkIn}
                min={format(new Date(), 'yyyy-MM-dd')}
                onChange={(e) => setCheckIn(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#101B2D]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#101B2D] text-sm focus:outline-none focus:border-[#C6A66B]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C6470] dark:text-[#A0A6B1] mb-1.5">
              Check-Out
            </label>
            <div className="relative">
              <Calendar className="w-4 h-4 text-[#C6A66B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="date"
                value={checkOut}
                min={checkIn}
                onChange={(e) => setCheckOut(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#101B2D]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#101B2D] text-sm focus:outline-none focus:border-[#C6A66B]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C6470] dark:text-[#A0A6B1] mb-1.5">
              Adults
            </label>
            <div className="relative">
              <Users className="w-4 h-4 text-[#C6A66B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={adults}
                onChange={(e) => setAdults(Number(e.target.value))}
                className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#101B2D]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#101B2D] text-sm focus:outline-none focus:border-[#C6A66B]"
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
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C6470] dark:text-[#A0A6B1] mb-1.5">
              Children
            </label>
            <select
              value={children}
              onChange={(e) => setChildren(Number(e.target.value))}
              className="w-full px-3 py-2.5 rounded-lg border border-[#101B2D]/15 dark:border-white/15 bg-[#F8F5EF] dark:bg-[#101B2D] text-sm focus:outline-none focus:border-[#C6A66B]"
            >
              {[0, 1, 2, 3, 4].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? 'Child' : 'Children'}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 px-5 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-[0.14em] hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            Check Availability
          </button>
        </form>
      </section>

      {/* Featured Accommodations */}
      <section className="max-w-[1320px] mx-auto px-6 py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#101B2D]/10 dark:border-white/10">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#9A7B3E] dark:text-[#C6A66B] font-semibold mb-2">
              Accommodations
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-balance">
              Suites &amp; Coastal Residences
            </h2>
          </div>
          <Link
            to="/rooms"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#101B2D] dark:text-[#C6A66B] hover:underline whitespace-nowrap"
          >
            <span>View All {rooms.length} Rooms &amp; Suites</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-8">
          {featuredRooms.map((room) => {
            const category = categories.find((c) => c.id === room.categoryId);
            return (
              <article
                key={room.id}
                className="group rounded-xl overflow-hidden bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="aspect-[16/10] overflow-hidden bg-[#101B2D]">
                  <HotelImage
                    src={room.images[0]}
                    alt={room.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-5">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#5C6470] dark:text-[#A0A6B1] mb-2">
                      <span>{category?.name || 'Suite'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{room.sizeSqFt} sq ft</span>
                      <span aria-hidden="true">·</span>
                      <span>Up to {room.maxGuests} Guests</span>
                    </div>
                    <h3 className="font-display text-2xl font-semibold">{room.title}</h3>
                    <p className="mt-2 text-sm text-[#5C6470] dark:text-[#A0A6B1] leading-relaxed">
                      {room.description}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#101B2D]/10 dark:border-white/10 flex items-center justify-between gap-4">
                    <div>
                      <span className="font-mono-tabular text-xl font-semibold">
                        {formatUsd(room.pricePerNight)}
                      </span>
                      <span className="text-xs text-[#5C6470] dark:text-[#A0A6B1]"> / night</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Link
                        to={`/rooms/${room.id}`}
                        className="text-xs font-semibold uppercase tracking-wider text-[#101B2D] dark:text-[#F4F1EA] hover:text-[#C6A66B] transition-colors whitespace-nowrap"
                      >
                        View Details
                      </Link>
                      <Link
                        to={`/book?roomId=${room.id}&checkIn=${checkIn}&checkOut=${checkOut}&adults=${adults}&children=${children}`}
                        className="px-4 py-2 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider hover:opacity-90 transition-opacity whitespace-nowrap"
                      >
                        Book Now
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* About Story Split */}
      <section className="border-y border-[#101B2D]/10 dark:border-white/10 bg-white dark:bg-[#171A21]">
        <div className="max-w-[1320px] mx-auto px-6 py-20 grid grid-cols-1 lg:grid-cols-2 gap-12 items-stretch">
          <div className="min-h-[340px] rounded-xl overflow-hidden">
            <HotelImage
              src={HOTEL_IMAGES.lobby}
              alt="THE GRANDHAVEN travertine concierge pavilion and cedar lobby"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex flex-col justify-center py-4">
            <p className="text-xs uppercase tracking-[0.18em] text-[#9A7B3E] dark:text-[#C6A66B] font-semibold mb-3">
              Our Heritage · Big Sur, California
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold leading-tight text-balance">
              Where Quiet Coastal Architecture Meets Five-Star Warmth
            </h2>
            <p className="mt-5 text-base text-[#5C6470] dark:text-[#A0A6B1] leading-relaxed">
              {settings.aboutStory}
            </p>
            <div className="mt-8 grid grid-cols-3 gap-6 pt-6 border-t border-[#101B2D]/10 dark:border-white/10">
              <div>
                <p className="font-display text-3xl font-semibold tabular-nums">{rooms.length}</p>
                <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1] mt-1">Coastal Suites &amp; Rooms</p>
              </div>
              <div>
                <p className="font-display text-3xl font-semibold tabular-nums">18 Acres</p>
                <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1] mt-1">Protected Bluff Estate</p>
              </div>
              <div>
                <p className="font-display text-3xl font-semibold tabular-nums">24 / 7</p>
                <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1] mt-1">Private Concierge</p>
              </div>
            </div>
            <div className="mt-8">
              <Link
                to="/about"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#101B2D] dark:text-[#C6A66B] hover:underline"
              >
                <span>Read Our Story &amp; Meet Leadership</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Dining & Wellness Highlights */}
      <section className="max-w-[1320px] mx-auto px-6 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 rounded-xl overflow-hidden bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 flex flex-col">
            <div className="aspect-[16/9]">
              <HotelImage
                src={HOTEL_IMAGES.dining}
                alt="Oceanis Terrace coastal fine dining at twilight"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-7 flex-1 flex flex-col justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-[#9A7B3E] dark:text-[#C6A66B] font-semibold mb-2">
                  Culinary · Oceanis Terrace
                </p>
                <h3 className="font-display text-3xl font-semibold">
                  Coastal California Fine Dining
                </h3>
                <p className="mt-2 text-sm text-[#5C6470] dark:text-[#A0A6B1] leading-relaxed">
                  Line-caught Monterey seafood, dry-aged Sonoma prime cuts, and Central Coast biodynamic wines served above the Pacific surf.
                </p>
                <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-[#101B2D]/10 dark:border-white/10">
                  {highlightDishes.map((dish) => (
                    <div key={dish.id} className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="font-medium truncate">{dish.name}</span>
                      <span className="font-mono-tabular text-xs text-[#9A7B3E] dark:text-[#C6A66B] shrink-0">
                        {formatUsd(dish.price)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-6">
                <Link
                  to="/dining"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider hover:opacity-90 transition-opacity"
                >
                  <span>Explore Menu &amp; Reserve Table</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl overflow-hidden bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 flex flex-col">
            <div className="aspect-[4/3]">
              <HotelImage
                src={HOTEL_IMAGES.spaPool}
                alt="Cliffside infinity pool and travertine spa sanctuary"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-7 flex-1 flex flex-col justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-[#9A7B3E] dark:text-[#C6A66B] font-semibold mb-2">
                  Wellness &amp; Estate
                </p>
                <h3 className="font-display text-3xl font-semibold">
                  Infinity Pool, Spa &amp; Amenities
                </h3>
                <p className="mt-2 text-sm text-[#5C6470] dark:text-[#A0A6B1] leading-relaxed">
                  Mineral cliffside infinity pool, botanical steam pavilion, private wellness suites, executive boardrooms, and valet service.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/amenities"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#101B2D]/20 dark:border-white/20 text-xs font-semibold uppercase tracking-wider hover:bg-[#101B2D]/5 dark:hover:bg-white/5 transition-colors"
                >
                  All Amenities
                </Link>
                <Link
                  to="/gallery"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#101B2D]/20 dark:border-white/20 text-xs font-semibold uppercase tracking-wider hover:bg-[#101B2D]/5 dark:hover:bg-white/5 transition-colors"
                >
                  View Gallery
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Special Offers & Privileges */}
      {activeCoupons.length > 0 && (
        <section className="border-t border-[#101B2D]/10 dark:border-white/10 bg-[#EDE7DC]/55 dark:bg-[#171A21]/60">
          <div className="max-w-[1320px] mx-auto px-6 py-16">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-[#9A7B3E] dark:text-[#C6A66B] font-semibold mb-2">
                  Direct Booking Privileges
                </p>
                <h2 className="font-display text-3xl font-semibold">Seasonal Resort Offers</h2>
              </div>
              <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1]">
                Apply any privilege code during checkout
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {activeCoupons.map((offer) => (
                <div
                  key={offer.id}
                  className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="font-mono-tabular text-sm font-bold tracking-wider text-[#9A7B3E] dark:text-[#C6A66B]">
                        {offer.code}
                      </span>
                      <Sparkles className="w-4 h-4 text-[#C6A66B]" />
                    </div>
                    <p className="text-sm text-[#101B2D] dark:text-[#F4F1EA] font-medium">
                      {offer.description}
                    </p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-[#101B2D]/10 dark:border-white/10 flex items-center justify-between text-xs text-[#5C6470] dark:text-[#A0A6B1]">
                    <span>Min. {formatUsd(offer.minBookingAmount)}</span>
                    <Link
                      to={`/book?coupon=${offer.code}`}
                      className="font-semibold text-[#101B2D] dark:text-[#C6A66B] hover:underline"
                    >
                      Apply Offer →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Guest Testimonials & Location Teaser */}
      <section className="max-w-[1320px] mx-auto px-6 py-20">
        <div className="mb-10">
          <p className="text-xs uppercase tracking-[0.18em] text-[#9A7B3E] dark:text-[#C6A66B] font-semibold mb-2">
            Guest Impressions
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold">
            Reflections From Recent Stays
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {approvedReviews.map((rev) => (
            <blockquote
              key={rev.id}
              className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-7 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-1 text-[#C6A66B] mb-4">
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                  ))}
                </div>
                <p className="text-sm text-[#101B2D] dark:text-[#F4F1EA] leading-relaxed">
                  “{rev.comment}”
                </p>
              </div>
              <footer className="mt-6 pt-4 border-t border-[#101B2D]/10 dark:border-white/10 text-xs">
                <p className="font-semibold">{rev.guestName}</p>
                <p className="text-[#5C6470] dark:text-[#A0A6B1] mt-0.5">
                  {rev.guestLocation} · {rev.roomTitle}
                </p>
              </footer>
            </blockquote>
          ))}
        </div>

        {/* Location Strip */}
        <div className="mt-16 rounded-xl bg-[#101B2D] text-white p-8 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <MapPin className="w-6 h-6 text-[#C6A66B] shrink-0 mt-1" />
            <div>
              <h3 className="font-display text-2xl font-semibold">
                Arrive Along Highway 1, Big Sur
              </h3>
              <p className="text-sm text-white/75 mt-1">{settings.address}</p>
            </div>
          </div>
          <Link
            to="/contact"
            className="px-6 py-3 rounded-lg bg-[#C6A66B] text-[#101B2D] text-xs font-semibold uppercase tracking-wider hover:opacity-90 transition-opacity whitespace-nowrap self-start md:self-auto"
          >
            Interactive Map &amp; Concierge
          </Link>
        </div>
      </section>
    </PublicLayout>
  );
};
