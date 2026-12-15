import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  CheckCircle2,
  ChevronDown,
  Clock,
  Globe,
  Mail,
  MapPin,
  Phone,
  Send,
} from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { ResortMap } from '../components/ResortMap';
import { useHotelData } from '../context/HotelDataContext';
import { useToast } from '../context/ToastContext';

interface ContactFormValues {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}

interface ContactPageProps {
  quotaExceeded?: boolean;
}

export const ContactPage: React.FC<ContactPageProps> = ({ quotaExceeded = false }) => {
  const { settings, submitContactInquiry } = useHotelData();
  const { showToast } = useToast();
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number>(0);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      subject: 'Suite Inquiry & Coastal Concierge',
      message: '',
    },
  });

  const faqs = [
    {
      q: 'What are the standard check-in and check-out times?',
      a: `Standard suite check-in begins at ${settings.checkInTime} and check-out is at ${settings.checkOutTime}. Early arrival and late departure privileges may be arranged through our coastal concierge subject to room turnover.`,
    },
    {
      q: 'What is the cancellation policy for direct bookings?',
      a: settings.cancellationPolicy,
    },
    {
      q: 'Are valet parking and EV charging included during our stay?',
      a: 'Yes. 24-hour valet parking and Level 2 / high-speed EV charging bays are included for overnight guests under the nightly resort amenity fee.',
    },
    {
      q: 'Can non-staying visitors dine at Oceanis Restaurant?',
      a: 'Oceanis welcomes both resort guests and coastal visitors by advance table reservation. You can book a table directly from our Dining page.',
    },
    {
      q: 'Is THE GRANDHAVEN a real hotel property?',
      a: 'No. THE GRANDHAVEN is a fictional Coastal California luxury resort built as a full-stack hospitality portfolio demonstration. No real charges or physical hotel bookings occur.',
    },
  ];

  const onSubmit = (values: ContactFormValues) => {
    const saved = submitContactInquiry({
      name: values.name.trim(),
      email: values.email.trim(),
      phone: values.phone.trim(),
      subject: values.subject.trim(),
      message: values.message.trim(),
    });
    setSubmittedRef(saved.id);
    reset();
    showToast('Inquiry Recorded', 'Your message has been logged with our concierge desk.');
  };

  return (
    <PublicLayout>
      <section className="max-w-[1320px] mx-auto px-6 py-16">
        <div className="max-w-2xl mb-12">
          <p className="text-xs uppercase tracking-[0.2em] text-[#9A7B3E] dark:text-[#C6A66B] font-semibold mb-2">
            Concierge &amp; Location
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold">
            Contact {settings.hotelName}
          </h1>
          <p className="mt-4 text-sm sm:text-base text-[#5C6470] dark:text-[#A0A6B1] leading-relaxed">
            Reach our fictional Big Sur concierge desk for private estate inquiries, coastal arrival transfers, group retreats, or culinary arrangements.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Column: Contact Details + Map */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-7 space-y-5">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-[#9A7B3E] dark:text-[#C6A66B] font-semibold">
                  Portfolio Demonstration Property
                </p>
                <h2 className="font-display text-2xl font-semibold mt-1">{settings.hotelName}</h2>
              </div>

              <div className="space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#C6A66B] shrink-0 mt-1" />
                  <div>
                    <p className="font-medium">Estate Address (Fictional)</p>
                    <p className="text-[#5C6470] dark:text-[#A0A6B1]">{settings.address}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-[#C6A66B] shrink-0 mt-1" />
                  <div>
                    <p className="font-medium">24-Hour Concierge Line</p>
                    <p className="text-[#5C6470] dark:text-[#A0A6B1]">{settings.phone}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-[#C6A66B] shrink-0 mt-1" />
                  <div>
                    <p className="font-medium">Reservations Desk</p>
                    <p className="text-[#5C6470] dark:text-[#A0A6B1]">{settings.email}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="w-4 h-4 text-[#C6A66B] shrink-0 mt-1" />
                  <div>
                    <p className="font-medium">Arrival &amp; Departure</p>
                    <p className="text-[#5C6470] dark:text-[#A0A6B1]">
                      Check-In: {settings.checkInTime} · Check-Out: {settings.checkOutTime}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Globe className="w-4 h-4 text-[#C6A66B] shrink-0 mt-1" />
                  <div>
                    <p className="font-medium">Social Channels</p>
                    <div className="flex flex-wrap gap-3 mt-1 text-xs font-medium text-[#9A7B3E] dark:text-[#C6A66B]">
                      {settings.socialInstagram && (
                        <a href={settings.socialInstagram} target="_blank" rel="noopener noreferrer" className="hover:underline">
                          Instagram
                        </a>
                      )}
                      {settings.socialFacebook && (
                        <a href={settings.socialFacebook} target="_blank" rel="noopener noreferrer" className="hover:underline">
                          Facebook
                        </a>
                      )}
                      {settings.socialX && (
                        <a href={settings.socialX} target="_blank" rel="noopener noreferrer" className="hover:underline">
                          X / Dispatch
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Interactive Google Map */}
            <div className="space-y-2">
              <ResortMap
                hotelName={settings.hotelName}
                address={settings.address}
                lat={settings.mapLat}
                lng={settings.mapLng}
                quotaExceeded={quotaExceeded}
              />
              <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1]">
                Located off California Highway 1 along the Big Sur headland ({settings.mapLat.toFixed(4)}° N, {Math.abs(settings.mapLng).toFixed(4)}° W).
              </p>
            </div>
          </div>

          {/* Right Column: Contact Form + FAQ */}
          <div className="lg:col-span-7 space-y-10">
            <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-7 sm:p-9">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold mb-2">
                Send a Concierge Inquiry
              </h2>
              <p className="text-sm text-[#5C6470] dark:text-[#A0A6B1] mb-6">
                Our guest relations specialists respond to every inquiry with tailored coastal recommendations.
              </p>

              {submittedRef && (
                <div className="mb-6 p-4 rounded-lg bg-emerald-500/10 border border-emerald-600/25 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-semibold text-emerald-800 dark:text-emerald-300">
                      Inquiry Received ({submittedRef})
                    </p>
                    <p className="text-emerald-700 dark:text-emerald-400/90 text-xs mt-0.5">
                      Recorded in local demonstration storage. Thank you for reaching out to THE GRANDHAVEN.
                    </p>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      placeholder="Claire Beaumont"
                      {...register('name', { required: 'Please enter your full name.' })}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm focus:outline-none focus:border-[#C6A66B]"
                    />
                    {errors.name && (
                      <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.name.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      placeholder="guest@example.com"
                      {...register('email', {
                        required: 'Email address is required.',
                        pattern: {
                          value: /^\S+@\S+\.\S+$/,
                          message: 'Enter a valid email address.',
                        },
                      })}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm focus:outline-none focus:border-[#C6A66B]"
                    />
                    {errors.email && (
                      <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.email.message}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                      Telephone
                    </label>
                    <input
                      type="tel"
                      placeholder="+1 (831) 555-0190"
                      {...register('phone')}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm focus:outline-none focus:border-[#C6A66B]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                      Inquiry Topic *
                    </label>
                    <select
                      {...register('subject', { required: true })}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm focus:outline-none focus:border-[#C6A66B]"
                    >
                      <option value="Suite Inquiry & Coastal Concierge">Suite Inquiry &amp; Coastal Concierge</option>
                      <option value="Oceanis Private Dining & Wine Cellar">Oceanis Private Dining &amp; Wine Cellar</option>
                      <option value="Executive Retreats & Events">Executive Retreats &amp; Events</option>
                      <option value="Spa & Wellness Appointments">Spa &amp; Wellness Appointments</option>
                      <option value="Airport Transfers & Valet">Airport Transfers &amp; Valet</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                    Message *
                  </label>
                  <textarea
                    rows={4}
                    placeholder="Share your preferred dates, suite preferences, or bespoke requests..."
                    {...register('message', {
                      required: 'Please include a brief message.',
                      minLength: { value: 10, message: 'Message must be at least 10 characters.' },
                    })}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm focus:outline-none focus:border-[#C6A66B]"
                  />
                  {errors.message && (
                    <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.message.message}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Concierge Message</span>
                </button>
              </form>
            </div>

            {/* FAQ Accordion */}
            <div className="rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-7 sm:p-9">
              <p className="text-xs uppercase tracking-[0.18em] text-[#9A7B3E] dark:text-[#C6A66B] font-semibold mb-1">
                Guest Information
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold mb-6">
                Frequently Asked Questions
              </h2>
              <div className="divide-y divide-[#101B2D]/10 dark:divide-white/10">
                {faqs.map((faq, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={faq.q} className="py-4 first:pt-0 last:pb-0">
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                        className="w-full flex items-center justify-between gap-4 text-left font-medium text-sm sm:text-base"
                        aria-expanded={isOpen}
                      >
                        <span>{faq.q}</span>
                        <ChevronDown
                          className={`w-4 h-4 text-[#C6A66B] shrink-0 transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <p className="mt-2.5 text-sm text-[#5C6470] dark:text-[#A0A6B1] leading-relaxed">
                          {faq.a}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
