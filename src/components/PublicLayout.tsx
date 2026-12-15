import React, { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useHotelData } from '../context/HotelDataContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';

interface PublicLayoutProps {
  children: React.ReactNode;
}

export const PublicLayout: React.FC<PublicLayoutProps> = ({ children }) => {
  const { settings, subscribeNewsletter } = useHotelData();
  const { user, isStaff } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const location = useLocation();

  const portalPath = !user ? '/portal/login' : isStaff ? '/admin' : '/guest';
  const portalLabel = !user ? 'Portal' : isStaff ? 'Admin' : 'Account';

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim() || !newsletterEmail.includes('@')) {
      showToast('Invalid Email', 'Please enter a valid email address.', 'error');
      return;
    }
    subscribeNewsletter(newsletterEmail);
    setNewsletterEmail('');
    showToast('Subscribed', 'You are now subscribed to seasonal notes from THE GRANDHAVEN.');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap shrink-0 text-sm transition-colors pb-0.5 border-b ${
      isActive
        ? 'text-[#101B2D] dark:text-[#F4F1EA] border-[#C6A66B] font-medium'
        : 'text-[#5C6470] dark:text-[#A0A6B1] border-transparent hover:text-[#101B2D] dark:hover:text-[#F4F1EA]'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F5EF] text-[#101B2D] dark:bg-[#101B2D] dark:text-[#F4F1EA] transition-colors duration-200">
      {/* Strict 3-Zone Top Bar Contract */}
      <header
        data-no-print="true"
        className="no-print sticky top-0 z-40 bg-[#F8F5EF]/92 dark:bg-[#101B2D]/92 backdrop-blur-md border-b border-[#101B2D]/10 dark:border-white/10"
      >
        <div className="max-w-[1320px] mx-auto px-6 h-18 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <Link
            to="/"
            className="font-display text-xl sm:text-2xl font-semibold tracking-[0.06em] text-[#101B2D] dark:text-[#F4F1EA] whitespace-nowrap shrink-0"
          >
            {settings.hotelName}
          </Link>

          {/* Zone 2: 5 concise single-line links */}
          <nav className="hidden lg:flex items-center gap-7" aria-label="Primary Navigation">
            <NavLink to="/rooms" className={navLinkClass}>
              Rooms
            </NavLink>
            <NavLink to="/dining" className={navLinkClass}>
              Dining
            </NavLink>
            <NavLink to="/amenities" className={navLinkClass}>
              Amenities
            </NavLink>
            <NavLink to="/gallery" className={navLinkClass}>
              Gallery
            </NavLink>
            <NavLink to="/contact" className={navLinkClass}>
              Contact
            </NavLink>
            <NavLink to={portalPath} className={navLinkClass}>
              {portalLabel}
            </NavLink>
          </nav>

          {/* Zone 3: 1 Primary CTA + Mobile Menu Trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/book"
              className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold tracking-wider uppercase hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              Book Your Stay
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="lg:hidden p-2 rounded-lg border border-[#101B2D]/15 dark:border-white/15 text-[#101B2D] dark:text-[#F4F1EA]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#101B2D]/10 dark:border-white/10 bg-[#F8F5EF] dark:bg-[#101B2D] px-6 py-5 space-y-3">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <Link to="/" onClick={() => setMobileMenuOpen(false)} className="py-2 font-medium">
                Home
              </Link>
              <Link to="/rooms" onClick={() => setMobileMenuOpen(false)} className="py-2 font-medium">
                Rooms &amp; Suites
              </Link>
              <Link to="/dining" onClick={() => setMobileMenuOpen(false)} className="py-2 font-medium">
                Dining
              </Link>
              <Link to="/amenities" onClick={() => setMobileMenuOpen(false)} className="py-2 font-medium">
                Amenities
              </Link>
              <Link to="/gallery" onClick={() => setMobileMenuOpen(false)} className="py-2 font-medium">
                Gallery
              </Link>
              <Link to="/about" onClick={() => setMobileMenuOpen(false)} className="py-2 font-medium">
                About Us
              </Link>
              <Link to="/contact" onClick={() => setMobileMenuOpen(false)} className="py-2 font-medium">
                Contact Us
              </Link>
              <Link to={portalPath} onClick={() => setMobileMenuOpen(false)} className="py-2 font-medium text-[#9A7B3E] dark:text-[#C6A66B]">
                {user ? `Open ${portalLabel}` : 'Portal Sign In'}
              </Link>
            </div>
            <div className="pt-3 border-t border-[#101B2D]/10 dark:border-white/10 flex items-center justify-between gap-3">
              <Link
                to="/book"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center px-4 py-2.5 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider"
              >
                Book Your Stay
              </Link>
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-[#101B2D]/15 dark:border-white/15 text-xs font-medium"
              >
                {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                <span>{theme === 'light' ? 'Dark' : 'Light'}</span>
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1" key={location.pathname}>
        {children}
      </main>

      {/* Editorial Footer */}
      <footer
        data-no-print="true"
        className="no-print border-t border-[#101B2D]/10 dark:border-white/10 bg-[#101B2D] text-[#F8F5EF]"
      >
        <div className="max-w-[1320px] mx-auto px-6 py-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <p className="font-display text-2xl font-semibold tracking-wider text-white">
              {settings.hotelName}
            </p>
            <p className="text-xs uppercase tracking-[0.2em] text-[#C6A66B] mt-1">
              {settings.tagline}
            </p>
            <p className="text-sm text-white/75 mt-4 leading-relaxed">
              A fictional five-star Coastal California resort demonstration in Big Sur showcasing complete booking, guest folio, and hotel operations management.
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C6A66B] mb-4">
              Explore
            </p>
            <ul className="space-y-2.5 text-sm text-white/80">
              <li>
                <Link to="/rooms" className="hover:text-white transition-colors">
                  Rooms &amp; Suites
                </Link>
              </li>
              <li>
                <Link to="/dining" className="hover:text-white transition-colors">
                  Oceanis Dining
                </Link>
              </li>
              <li>
                <Link to="/amenities" className="hover:text-white transition-colors">
                  Spa &amp; Amenities
                </Link>
              </li>
              <li>
                <Link to="/gallery" className="hover:text-white transition-colors">
                  Estate Gallery
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  About Our Heritage
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">
                  Contact &amp; Directions
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C6A66B] mb-4">
              Concierge &amp; Portals
            </p>
            <div className="space-y-2 text-sm text-white/80">
              <p>{settings.address}</p>
              <p>{settings.phone}</p>
              <p>{settings.email}</p>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                to={portalPath}
                className="text-xs font-semibold uppercase tracking-wider text-[#C6A66B] hover:underline"
              >
                {user ? `Go to ${portalLabel}` : 'Guest & Staff Portal'}
              </Link>
              <span className="text-white/30" aria-hidden="true">
                ·
              </span>
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex items-center gap-1.5 text-xs text-white/80 hover:text-white transition-colors"
              >
                {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
                <span>{theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}</span>
              </button>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C6A66B] mb-4">
              Coastal Dispatch
            </p>
            <p className="text-sm text-white/75 mb-4">
              Receive seasonal culinary menus, coastal wellness retreats, and preferred direct suite offers.
            </p>
            <form onSubmit={handleNewsletterSubmit} className="flex gap-2">
              <input
                type="email"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Email address"
                aria-label="Newsletter email address"
                className="flex-1 min-w-0 px-3.5 py-2.5 rounded-lg bg-white/10 border border-white/15 text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-[#C6A66B]"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-lg bg-[#C6A66B] text-[#101B2D] text-xs font-semibold uppercase tracking-wider hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
              >
                Join
              </button>
            </form>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="max-w-[1320px] mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/60">
            <p>© {new Date().getFullYear()} {settings.hotelName} · Portfolio Demonstration Resort</p>
            <div className="flex items-center gap-4">
              <span>Check-in {settings.checkInTime}</span>
              <span aria-hidden="true">·</span>
              <span>Check-out {settings.checkOutTime}</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
