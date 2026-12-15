import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass, HeartHandshake, ShieldCheck, Sparkles } from 'lucide-react';
import { HotelImage } from '../components/HotelImage';
import { PublicLayout } from '../components/PublicLayout';
import { useHotelData } from '../context/HotelDataContext';
import { HOTEL_IMAGES } from '../types/hotel';

export const AboutPage: React.FC = () => {
  const { settings, staff, rooms } = useHotelData();
  const leadershipTeam = staff.filter((s) => s.featuredOnAbout && s.active);

  return (
    <PublicLayout>
      {/* Hero Banner */}
      <section className="relative py-20 lg:py-28 bg-[#101B2D] text-white overflow-hidden">
        <div className="absolute inset-0">
          <HotelImage
            src={HOTEL_IMAGES.lobby}
            alt="The Grand Pavilion Lobby at THE GRANDHAVEN"
            className="w-full h-full object-cover opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#101B2D] via-[#101B2D]/70 to-[#101B2D]/40" />
        </div>
        <div className="relative z-10 max-w-[1320px] mx-auto px-6">
          <p className="text-xs uppercase tracking-[0.2em] text-[#C6A66B] font-semibold mb-3">
            Our Heritage &amp; Philosophy
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold max-w-3xl leading-tight text-balance">
            {settings.hotelName}: {settings.tagline}
          </h1>
          <p className="mt-4 text-base text-white/80 max-w-2xl leading-relaxed">
            Set above the Pacific surf in Big Sur, California, our fictional demonstration estate pairs warm coastal craftsmanship with intuitive five-star service.
          </p>
        </div>
      </section>

      {/* Hotel Story */}
      <section className="max-w-[1320px] mx-auto px-6 py-16 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6 space-y-5">
          <p className="text-xs uppercase tracking-[0.18em] text-[#9A7B3E] dark:text-[#C6A66B] font-semibold">
            The Estate Story
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold">
            Architectural Calm Along the Big Sur Coast
          </h2>
          <p className="text-sm sm:text-base text-[#5C6470] dark:text-[#A0A6B1] leading-relaxed">
            {settings.aboutStory}
          </p>
          <p className="text-sm sm:text-base text-[#5C6470] dark:text-[#A0A6B1] leading-relaxed">
            Built with reclaimed coastal redwood, quarried Carmel stone, and expansive acoustic glass, the property comprises {rooms.length} curated rooms and suites tailored for restorative coastal living.
          </p>
          <div className="pt-4 flex flex-wrap gap-4">
            <Link
              to="/rooms"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider hover:opacity-90 transition-opacity"
            >
              <span>Explore Accommodations</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              to="/amenities"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-[#101B2D]/20 dark:border-white/20 text-xs font-semibold uppercase tracking-wider hover:border-[#C6A66B] transition-colors"
            >
              <span>View Facilities</span>
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#101B2D]/10 dark:border-white/10">
            <HotelImage
              src={HOTEL_IMAGES.hero}
              alt="THE GRANDHAVEN Coastal Cliffside Grounds"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Mission, Vision, Philosophy */}
      <section className="border-y border-[#101B2D]/10 dark:border-white/10 bg-white dark:bg-[#171A21]">
        <div className="max-w-[1320px] mx-auto px-6 py-16 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="p-6 rounded-xl bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/10 dark:border-white/10">
            <Compass className="w-6 h-6 text-[#C6A66B] mb-4" />
            <h3 className="font-display text-2xl font-semibold mb-2">Hospitality Philosophy</h3>
            <p className="text-sm text-[#5C6470] dark:text-[#A0A6B1] leading-relaxed">
              True American luxury feels effortless and unhurried—anticipating preferences before arrival while honoring privacy, quiet mornings, and genuine warmth.
            </p>
          </div>

          <div className="p-6 rounded-xl bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/10 dark:border-white/10">
            <HeartHandshake className="w-6 h-6 text-[#C6A66B] mb-4" />
            <h3 className="font-display text-2xl font-semibold mb-2">Our Mission</h3>
            <p className="text-sm text-[#5C6470] dark:text-[#A0A6B1] leading-relaxed">
              To deliver serene coastal stays rooted in Central Coast sustainability, wood-fired local gastronomy, and attentive concierge craftsmanship.
            </p>
          </div>

          <div className="p-6 rounded-xl bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/10 dark:border-white/10">
            <Sparkles className="w-6 h-6 text-[#C6A66B] mb-4" />
            <h3 className="font-display text-2xl font-semibold mb-2">Our Vision</h3>
            <p className="text-sm text-[#5C6470] dark:text-[#A0A6B1] leading-relaxed">
              To stand as Coastal California&apos;s benchmark sanctuary where architectural restraint, ocean conservation, and five-star service harmonize.
            </p>
          </div>
        </div>
      </section>

      {/* Facilities Snapshot */}
      <section className="max-w-[1320px] mx-auto px-6 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 overflow-hidden">
          <div className="lg:col-span-5 aspect-[4/3] h-full">
            <HotelImage
              src={HOTEL_IMAGES.dining}
              alt="Oceanis Dining Terrace"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-7 p-8 lg:p-10">
            <p className="text-xs uppercase tracking-[0.18em] text-[#9A7B3E] dark:text-[#C6A66B] font-semibold mb-2">
              Estate Facilities
            </p>
            <h2 className="font-display text-3xl font-semibold mb-4">
              Designed for Rest, Gastronomy &amp; Executive Retreats
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-[#5C6470] dark:text-[#A0A6B1]">
              <p>· Cliffside Heated Saltwater Infinity Pool</p>
              <p>· Oceanis Coastal Restaurant &amp; 650-Label Cellar</p>
              <p>· Redwood Cedar &amp; Marine Wellness Spa</p>
              <p>· 24-Hour Pacific Movement Studio</p>
              <p>· The Cypress Executive Boardroom</p>
              <p>· 24-Hour Valet, EV Charging &amp; Suite Dining</p>
            </div>
            <div className="mt-6">
              <Link
                to="/amenities"
                className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#101B2D] dark:text-[#C6A66B] hover:underline"
              >
                <span>Explore Full Facilities Guide</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Leadership Team (Fictional Demo Profiles) */}
      <section className="max-w-[1320px] mx-auto px-6 pb-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#9A7B3E] dark:text-[#C6A66B] font-semibold mb-2">
              Hospitality Leadership
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold">
              Meet Our Executive Team
            </h2>
          </div>
          <p className="inline-flex items-center gap-1.5 text-xs text-[#5C6470] dark:text-[#A0A6B1]">
            <ShieldCheck className="w-4 h-4 text-[#C6A66B]" />
            <span>Fictional Demonstration Profiles</span>
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {leadershipTeam.map((member) => {
            const initials = member.fullName
              .split(' ')
              .map((n) => n[0])
              .slice(0, 2)
              .join('');
            return (
              <div
                key={member.id}
                className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 rounded-full bg-[#101B2D] dark:bg-[#C6A66B] text-[#C6A66B] dark:text-[#101B2D] font-display text-lg font-semibold flex items-center justify-center mb-4">
                    {initials}
                  </div>
                  <h3 className="font-display text-xl font-semibold">{member.fullName}</h3>
                  <p className="text-xs uppercase tracking-wider text-[#9A7B3E] dark:text-[#C6A66B] font-semibold mt-1">
                    {member.roleTitle}
                  </p>
                  <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1] mt-0.5">
                    {member.department}
                  </p>
                  <p className="text-sm text-[#5C6470] dark:text-[#A0A6B1] leading-relaxed mt-4">
                    {member.bio}
                  </p>
                </div>
                <p className="mt-5 pt-3 border-t border-[#101B2D]/10 dark:border-white/10 text-[11px] uppercase tracking-wider text-[#8B9099]">
                  Demo Leadership Profile
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </PublicLayout>
  );
};
