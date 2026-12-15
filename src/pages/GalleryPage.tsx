import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { HotelImage } from '../components/HotelImage';
import { PublicLayout } from '../components/PublicLayout';
import { HOTEL_IMAGES } from '../types/hotel';

type GalleryCategory =
  | 'All'
  | 'Exterior'
  | 'Lobby'
  | 'Guest Rooms'
  | 'Suites'
  | 'Restaurant'
  | 'Swimming Pool'
  | 'Spa'
  | 'Events';

interface GalleryItem {
  id: string;
  title: string;
  category: Exclude<GalleryCategory, 'All'>;
  caption: string;
  src: string;
}

const GALLERY_CATEGORIES: GalleryCategory[] = [
  'All',
  'Exterior',
  'Lobby',
  'Guest Rooms',
  'Suites',
  'Restaurant',
  'Swimming Pool',
  'Spa',
  'Events',
];

const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'gal-1',
    title: 'Coastal Bluff Estate at Golden Hour',
    category: 'Exterior',
    caption: 'Main limestone headland overlooking the Big Sur marine sanctuary along Coast Ridge Highway.',
    src: HOTEL_IMAGES.hero,
  },
  {
    id: 'gal-2',
    title: 'Grand Pavilion Arrival & Hearth',
    category: 'Lobby',
    caption: 'Vaulted reclaimed redwood beams, coastal travertine flooring, and evening arrival concierge desk.',
    src: HOTEL_IMAGES.lobby,
  },
  {
    id: 'gal-3',
    title: 'Presidential Coastal Residence',
    category: 'Suites',
    caption: 'Panoramic oceanfront living salon featuring private wraparound dining terrace and limestone fireplace.',
    src: HOTEL_IMAGES.presidential,
  },
  {
    id: 'gal-4',
    title: 'Deluxe King Coastal Retreat',
    category: 'Guest Rooms',
    caption: 'Custom walnut millwork, Belgian linen drapery, and Pacific-facing private balcony.',
    src: HOTEL_IMAGES.deluxeKing,
  },
  {
    id: 'gal-5',
    title: 'Oceanis Cliffside Terrace',
    category: 'Restaurant',
    caption: 'Candlelit coastal table service overlooking breaking Pacific swells beneath the Monterey cypresses.',
    src: HOTEL_IMAGES.dining,
  },
  {
    id: 'gal-6',
    title: 'Saltwater Cliffside Infinity Pool',
    category: 'Swimming Pool',
    caption: '84°F heated mineral infinity edge suspended directly above the Big Sur coastline.',
    src: HOTEL_IMAGES.spaPool,
  },
  {
    id: 'gal-7',
    title: 'Redwood & Marine Thermal Sanctuary',
    category: 'Spa',
    caption: 'Restorative cedarwood steam rooms, private oceanfront soaking decks, and botanical wellness rituals.',
    src: HOTEL_IMAGES.spaPool,
  },
  {
    id: 'gal-8',
    title: 'Private Terrace Gala & Executive Gatherings',
    category: 'Events',
    caption: 'Curated sunset receptions and intimate coastal boardroom retreats with dedicated culinary service.',
    src: HOTEL_IMAGES.dining,
  },
  {
    id: 'gal-9',
    title: 'Grand Luxury Suite Salon',
    category: 'Suites',
    caption: 'Expansive architectural suite framing uninterrupted views across the Pacific horizon.',
    src: HOTEL_IMAGES.presidential,
  },
  {
    id: 'gal-10',
    title: 'Cypress Courtyard Promenade',
    category: 'Exterior',
    caption: 'Lantern-lit coastal stone pathways connecting guest wings to the Oceanis dining pavilion.',
    src: HOTEL_IMAGES.hero,
  },
];

export const GalleryPage: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<GalleryCategory>('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const filteredItems = useMemo(() => {
    if (selectedCategory === 'All') return GALLERY_ITEMS;
    return GALLERY_ITEMS.filter((item) => item.category === selectedCategory);
  }, [selectedCategory]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (lightboxIndex === null) return;
      if (e.key === 'Escape') {
        setLightboxIndex(null);
      } else if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % filteredItems.length));
      } else if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + filteredItems.length) % filteredItems.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [filteredItems.length, lightboxIndex]);

  const activeItem = lightboxIndex !== null ? filteredItems[lightboxIndex] : null;

  return (
    <PublicLayout>
      <section className="max-w-[1320px] mx-auto px-6 py-16">
        <div className="max-w-2xl mb-10">
          <p className="text-xs uppercase tracking-[0.2em] text-[#9A7B3E] dark:text-[#C6A66B] font-semibold mb-2">
            Visual Portfolio
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold">
            THE GRANDHAVEN Gallery
          </h1>
          <p className="mt-4 text-sm sm:text-base text-[#5C6470] dark:text-[#A0A6B1] leading-relaxed">
            Explore our cliffside architecture, coastal accommodations, Oceanis dining terrace, and saltwater spa sanctuary in Big Sur.
          </p>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-2 pb-6 mb-8 border-b border-[#101B2D]/10 dark:border-white/10">
          {GALLERY_CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => {
                  setSelectedCategory(category);
                  setLightboxIndex(null);
                }}
                className={`px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-colors ${
                  active
                    ? 'bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D]'
                    : 'bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 text-[#5C6470] dark:text-[#A0A6B1] hover:text-[#101B2D] dark:hover:text-[#F4F1EA]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Gallery Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setLightboxIndex(idx)}
              className="group text-left rounded-xl overflow-hidden bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 hover:border-[#C6A66B]/70 transition-all"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden">
                <HotelImage
                  src={item.src}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute top-3 right-3 p-2 rounded-lg bg-[#101B2D]/75 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                  <Expand className="w-4 h-4" />
                </div>
              </div>
              <div className="p-5">
                <p className="text-xs uppercase tracking-[0.16em] text-[#9A7B3E] dark:text-[#C6A66B] font-semibold">
                  {item.category}
                </p>
                <h2 className="font-display text-xl font-semibold mt-1">{item.title}</h2>
                <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1] mt-2 leading-relaxed">
                  {item.caption}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Interactive Lightbox Modal */}
      {activeItem && lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="relative max-w-5xl w-full bg-[#101B2D] rounded-xl overflow-hidden border border-white/15"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 text-white">
              <div>
                <p className="text-xs uppercase tracking-widest text-[#C6A66B] font-semibold">
                  {activeItem.category} · {lightboxIndex + 1} of {filteredItems.length}
                </p>
                <h3 className="font-display text-xl font-semibold mt-0.5">{activeItem.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                aria-label="Close lightbox"
                className="p-2 rounded-lg hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative aspect-[16/9] w-full bg-black">
              <HotelImage
                src={activeItem.src}
                alt={activeItem.title}
                className="w-full h-full object-cover"
              />
              {filteredItems.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous image"
                    onClick={() =>
                      setLightboxIndex((lightboxIndex - 1 + filteredItems.length) % filteredItems.length)
                    }
                    className="absolute left-4 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next image"
                    onClick={() => setLightboxIndex((lightboxIndex + 1) % filteredItems.length)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            <div className="px-6 py-4 text-sm text-white/80">{activeItem.caption}</div>
          </div>
        </div>
      )}
    </PublicLayout>
  );
};
