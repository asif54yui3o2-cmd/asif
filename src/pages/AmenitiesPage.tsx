import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Car,
  Clock,
  Compass,
  Dumbbell,
  Sparkles,
  UtensilsCrossed,
  Waves,
  Wifi,
} from 'lucide-react';
import { HotelImage } from '../components/HotelImage';
import { PublicLayout } from '../components/PublicLayout';
import { HOTEL_IMAGES } from '../types/hotel';

interface AmenityDetail {
  title: string;
  category: string;
  hours: string;
  location: string;
  description: string;
  highlights: string[];
  Icon: React.ComponentType<{ className?: string }>;
  ctaLabel?: string;
  ctaPath?: string;
}

const RESORT_AMENITIES: AmenityDetail[] = [
  {
    title: 'Cliffside Heated Infinity Pool',
    category: 'Swimming Pool',
    hours: '06:30 AM – 10:00 PM',
    location: 'West Pacific Terrace',
    description:
      'Saltwater mineral infinity pool heated year-round to 84°F overlooking the Big Sur marine sanctuary, accompanied by teak cabanas and poolside coastal refreshments.',
    highlights: ['Heated mineral saltwater', 'Private oceanfront cabanas', 'Sunset towel & cold-pressed juice service'],
    Icon: Waves,
    ctaLabel: 'Book Poolside Suite',
    ctaPath: '/rooms',
  },
  {
    title: 'Redwood Cedar & Marine Spa',
    category: 'Spa & Wellness',
    hours: '08:00 AM – 08:30 PM',
    location: 'Lower Sanctuary Pavilion',
    description:
      'Botanical coastal therapies combining cold-pressed kelp wraps, heated basalt stone massages, eucalyptus cedar steam rooms, and private ocean-view soaking tubs.',
    highlights: ['Six private ocean-view treatment suites', 'Cedarwood sauna & cold plunge', 'Organic Big Sur botanicals'],
    Icon: Sparkles,
    ctaLabel: 'Reserve Spa Stay',
    ctaPath: '/book',
  },
  {
    title: 'Pacific Movement & Fitness Studio',
    category: 'Fitness Center',
    hours: 'Open 24 Hours',
    location: 'Garden Courtyard Level',
    description:
      'Floor-to-ceiling redwood canyon views paired with Olympic free weights, rowing ergometers, reformer Pilates apparatus, and morning coastal breathwork sessions.',
    highlights: ['24-hour keycard access', 'Private coastal trail running maps', 'Complimentary chilled eucalyptus towels'],
    Icon: Dumbbell,
  },
  {
    title: 'Oceanis Signature Dining',
    category: 'Fine Dining',
    hours: '07:00 AM – 10:30 PM',
    location: 'Main Cliffside Pavilion',
    description:
      'Wood-fired Monterey Bay seafood, heritage Salinas Valley produce, and a 650-label coastal wine cellar served across sunlit coastal terraces and fireside booths.',
    highlights: ['Tasting & à la carte seasonal menus', 'Central Coast sommelier cellar', 'Private cliffside chef table'],
    Icon: UtensilsCrossed,
    ctaLabel: 'Explore Dining & Tables',
    ctaPath: '/dining',
  },
  {
    title: 'The Cypress Boardroom & Pavilions',
    category: 'Conference Facilities',
    hours: '07:00 AM – 11:00 PM',
    location: 'North Heritage Wing',
    description:
      'Acoustically tuned executive boardrooms and ocean-terrace event lawns equipped with 4K dual-laser projection, fiber uplinks, and dedicated culinary catering.',
    highlights: ['Up to 120 guests reception capacity', 'Executive hybrid conferencing', 'Dedicated event concierge'],
    Icon: Briefcase,
    ctaLabel: 'Inquire for Events',
    ctaPath: '/contact',
  },
  {
    title: 'Private Fiber & Mesh Connectivity',
    category: 'Free Wi-Fi',
    hours: 'Complimentary 24/7',
    location: 'Property-Wide',
    description:
      'Enterprise symmetrical fiber Wi-Fi seamlessly blankets every suite, redwood courtyard, terrace dining table, and poolside cabana with zero bandwidth throttling.',
    highlights: ['Complimentary multi-device pairing', 'Dedicated conference VLANs', 'In-suite wireless charging hubs'],
    Icon: Wifi,
  },
  {
    title: 'In-Suite Coastal Dining',
    category: 'Room Service',
    hours: 'Open 24 Hours',
    location: 'Direct to Guest Suites',
    description:
      'Unrushed white-linen breakfast delivered to your oceanfront balcony at dawn, or wood-fired dinner and vintage cellar pairings served fireside in your suite.',
    highlights: ['Average 28-minute suite delivery', 'Order directly online or via telephone', 'Late-night artisanal coastal menu'],
    Icon: Clock,
    ctaLabel: 'Order In-Room Service',
    ctaPath: '/dining',
  },
  {
    title: 'Valet & EV Arrival Court',
    category: 'Parking',
    hours: '24-Hour Attendants',
    location: 'Main Coastal Porte-Cochère',
    description:
      'Discrete 24-hour valet parking beneath ancient Monterey cypresses, featuring Level 2 and high-speed electric vehicle charging stalls included in your nightly stay.',
    highlights: ['Complimentary EV charging', 'Covered coastal carriage house', 'Luggage & valet text retrieval'],
    Icon: Car,
  },
  {
    title: 'Big Sur Coastal Concierge',
    category: 'Concierge Service',
    hours: '06:00 AM – 11:00 PM',
    location: 'Grand Pavilion Lobby',
    description:
      'Curated private coastal drives, Carmel Valley vineyard tastings, guided redwood hikes, helicopter transfers, and bespoke celebration planning tailored before arrival.',
    highlights: ['Private coastal chauffeur transfers', 'Guided redwood & tidepool excursions', 'Pre-arrival suite personalization'],
    Icon: Compass,
    ctaLabel: 'Contact Concierge',
    ctaPath: '/contact',
  },
];

export const AmenitiesPage: React.FC = () => {
  return (
    <PublicLayout>
      {/* Editorial Hero Banner */}
      <section className="relative py-20 lg:py-28 bg-[#101B2D] text-white overflow-hidden">
        <div className="absolute inset-0">
          <HotelImage
            src={HOTEL_IMAGES.spaPool}
            alt="Cliffside Infinity Pool and Spa Sanctuary at THE GRANDHAVEN"
            className="w-full h-full object-cover opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#101B2D]/95 via-[#101B2D]/75 to-[#101B2D]/40" />
        </div>
        <div className="relative z-10 max-w-[1320px] mx-auto px-6">
          <p className="text-xs uppercase tracking-[0.2em] text-[#C6A66B] font-semibold mb-3">
            Sanctuary &amp; Facilities
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold max-w-2xl leading-tight text-balance">
            Curated Experiences Between Redwood &amp; Ocean
          </h1>
          <p className="mt-4 text-base text-white/80 max-w-xl leading-relaxed">
            Every facility at THE GRANDHAVEN is thoughtfully integrated into the Big Sur headland—designed for restoration, movement, dining, and seamless business gatherings.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/book"
              className="px-6 py-3 rounded-lg bg-[#C6A66B] text-[#101B2D] text-xs font-semibold uppercase tracking-wider hover:opacity-90 transition-opacity"
            >
              Reserve Your Stay
            </Link>
            <Link
              to="/dining"
              className="px-6 py-3 rounded-lg border border-white/30 text-white text-xs font-semibold uppercase tracking-wider hover:bg-white/10 transition-colors"
            >
              Oceanis Dining
            </Link>
          </div>
        </div>
      </section>

      {/* Feature Pair */}
      <section className="max-w-[1320px] mx-auto px-6 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center rounded-xl overflow-hidden bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10">
          <div className="aspect-[4/3] w-full overflow-hidden">
            <HotelImage
              src={HOTEL_IMAGES.spaPool}
              alt="Cliffside Heated Saltwater Infinity Pool"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-8 lg:p-12">
            <p className="text-xs uppercase tracking-[0.18em] text-[#9A7B3E] dark:text-[#C6A66B] font-semibold mb-2">
              Signature Wellness
            </p>
            <h2 className="font-display text-3xl font-semibold mb-4">
              Pacific Infinity Terrace &amp; Cedar Spa
            </h2>
            <p className="text-sm text-[#5C6470] dark:text-[#A0A6B1] leading-relaxed mb-6">
              Suspended above the surf along the Big Sur bluffs, our wellness wing unites thermal cedarwood saunas, saltwater mineral soaking, and organic marine botanicals harvested responsibly along the Central Coast.
            </p>
            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-[#101B2D]/10 dark:border-white/10 text-xs">
              <div>
                <p className="font-semibold text-[#101B2D] dark:text-[#F4F1EA]">Infinity Pool</p>
                <p className="text-[#5C6470] dark:text-[#A0A6B1] mt-0.5">06:30 AM – 10:00 PM Daily</p>
              </div>
              <div>
                <p className="font-semibold text-[#101B2D] dark:text-[#F4F1EA]">Spa Treatments</p>
                <p className="text-[#5C6470] dark:text-[#A0A6B1] mt-0.5">08:00 AM – 08:30 PM Daily</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 9 Core Amenities Grid */}
      <section className="max-w-[1320px] mx-auto px-6 pb-20">
        <div className="mb-10 max-w-2xl">
          <p className="text-xs uppercase tracking-[0.18em] text-[#9A7B3E] dark:text-[#C6A66B] font-semibold mb-2">
            Complete Resort Directory
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold">
            Five-Star Services &amp; Amenities
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {RESORT_AMENITIES.map((item) => {
            const { Icon } = item;
            return (
              <div
                key={item.category}
                className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-7 flex flex-col justify-between hover:border-[#C6A66B]/60 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-4 mb-5">
                    <div className="w-11 h-11 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/10 dark:border-white/10 flex items-center justify-center text-[#C6A66B]">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-medium text-[#9A7B3E] dark:text-[#C6A66B] uppercase tracking-wider">
                      {item.category}
                    </span>
                  </div>

                  <h3 className="font-display text-2xl font-semibold mb-2">{item.title}</h3>
                  <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1] mb-3 font-medium">
                    {item.hours} · {item.location}
                  </p>
                  <p className="text-sm text-[#5C6470] dark:text-[#A0A6B1] leading-relaxed mb-5">
                    {item.description}
                  </p>

                  <ul className="space-y-2 border-t border-[#101B2D]/10 dark:border-white/10 pt-4 text-xs text-[#101B2D] dark:text-[#F4F1EA]">
                    {item.highlights.map((hl) => (
                      <li key={hl} className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#C6A66B] shrink-0" />
                        <span>{hl}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {item.ctaLabel && item.ctaPath && (
                  <div className="mt-6 pt-4 border-t border-[#101B2D]/10 dark:border-white/10">
                    <Link
                      to={item.ctaPath}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#101B2D] dark:text-[#C6A66B] hover:gap-2.5 transition-all"
                    >
                      <span>{item.ctaLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </PublicLayout>
  );
};
