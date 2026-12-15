import React, { useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { format } from 'date-fns';
import {
  BarChart3,
  BedDouble,
  Bell,
  CalendarCheck,
  CreditCard,
  ExternalLink,
  FileText,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  Tag,
  UserCog,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { AdminInvoicesSection, AdminPaymentsSection } from '../components/admin/AdminBillingSection';
import {
  AdminOffersSection,
  AdminRestaurantSection,
  AdminReviewsSection,
  AdminStaffSection,
} from '../components/admin/AdminHospitalitySection';
import { AdminOverviewSection } from '../components/admin/AdminOverviewSection';
import {
  AdminContentSection,
  AdminReportsSection,
  AdminSettingsSection,
} from '../components/admin/AdminReportsCmsSettingsSection';
import { AdminReservationsSection } from '../components/admin/AdminReservationsSection';
import { AdminGuestsSection, AdminRoomsSection } from '../components/admin/AdminRoomsGuestsSection';
import { PrintModal } from '../components/print/PrintModal';
import { useAuth } from '../context/AuthContext';
import { useHotelData } from '../context/HotelDataContext';
import { useTheme } from '../context/ThemeContext';
import { Invoice, Payment, UserRole } from '../types/hotel';

type AdminModuleId =
  | 'overview'
  | 'reservations'
  | 'rooms'
  | 'guests'
  | 'payments'
  | 'invoices'
  | 'restaurant'
  | 'staff'
  | 'offers'
  | 'reviews'
  | 'reports'
  | 'content'
  | 'settings';

interface SidebarModule {
  id: AdminModuleId;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
  allowedRoles: UserRole[];
}

const ADMIN_MODULES: SidebarModule[] = [
  {
    id: 'overview',
    label: '1. Overview',
    Icon: LayoutDashboard,
    allowedRoles: ['super_admin', 'hotel_manager', 'receptionist', 'accountant'],
  },
  {
    id: 'reservations',
    label: '2. Reservations',
    Icon: CalendarCheck,
    allowedRoles: ['super_admin', 'hotel_manager', 'receptionist', 'accountant'],
  },
  {
    id: 'rooms',
    label: '3. Room Management',
    Icon: BedDouble,
    allowedRoles: ['super_admin', 'hotel_manager', 'receptionist'],
  },
  {
    id: 'guests',
    label: '4. Guest Management',
    Icon: Users,
    allowedRoles: ['super_admin', 'hotel_manager', 'receptionist', 'accountant'],
  },
  {
    id: 'payments',
    label: '5. Payments',
    Icon: CreditCard,
    allowedRoles: ['super_admin', 'hotel_manager', 'accountant'],
  },
  {
    id: 'invoices',
    label: '6. Invoices & Receipts',
    Icon: FileText,
    allowedRoles: ['super_admin', 'hotel_manager', 'receptionist', 'accountant'],
  },
  {
    id: 'restaurant',
    label: '7. Restaurant',
    Icon: UtensilsCrossed,
    allowedRoles: ['super_admin', 'hotel_manager', 'receptionist'],
  },
  {
    id: 'staff',
    label: '8. Staff Management',
    Icon: UserCog,
    allowedRoles: ['super_admin', 'hotel_manager'],
  },
  {
    id: 'offers',
    label: '9. Offers & Discounts',
    Icon: Tag,
    allowedRoles: ['super_admin', 'hotel_manager'],
  },
  {
    id: 'reviews',
    label: '10. Reviews',
    Icon: MessageSquare,
    allowedRoles: ['super_admin', 'hotel_manager'],
  },
  {
    id: 'reports',
    label: '11. Reports & Analytics',
    Icon: BarChart3,
    allowedRoles: ['super_admin', 'hotel_manager', 'accountant'],
  },
  {
    id: 'content',
    label: '12. Website Content',
    Icon: Globe,
    allowedRoles: ['super_admin', 'hotel_manager'],
  },
  {
    id: 'settings',
    label: '13. Settings',
    Icon: Settings,
    allowedRoles: ['super_admin', 'hotel_manager'],
  },
];

export const AdminDashboardPage: React.FC = () => {
  const { user, authReady, authMode, isStaff, logout } = useAuth();
  const {
    settings,
    reservations,
    rooms,
    guests,
    invoices,
    invoiceItems,
    payments,
    activityLogs,
  } = useHotelData();
  const { theme, toggleTheme } = useTheme();

  const [activeModule, setActiveModule] = useState<AdminModuleId>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [jumpInvoiceId, setJumpInvoiceId] = useState<string | null>(null);
  const [printRequest, setPrintRequest] = useState<{
    invoice: Invoice;
    formatMode: 'a4' | 'thermal';
    focusedPayment?: Payment | null;
  } | null>(null);

  const allowedModules = useMemo(() => {
    if (!user) return [];
    return ADMIN_MODULES.filter((m) => m.allowedRoles.includes(user.role));
  }, [user]);

  const activeModuleMeta =
    allowedModules.find((m) => m.id === activeModule) || allowedModules[0] || ADMIN_MODULES[0];

  const globalResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return null;
    return {
      reservations: reservations
        .filter((r) => `${r.bookingRef} ${r.guestName} ${r.roomNumber}`.toLowerCase().includes(q))
        .slice(0, 4),
      guests: guests
        .filter((g) => `${g.firstName} ${g.lastName} ${g.email}`.toLowerCase().includes(q))
        .slice(0, 4),
      rooms: rooms
        .filter((rm) => `${rm.roomNumber} ${rm.title}`.toLowerCase().includes(q))
        .slice(0, 4),
      invoices: invoices
        .filter((inv) => `${inv.invoiceNumber} ${inv.bookingRef} ${inv.guestName}`.toLowerCase().includes(q))
        .slice(0, 4),
    };
  }, [globalSearch, guests, invoices, reservations, rooms]);

  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const notificationItems = useMemo(() => {
    const checkInsToday = reservations.filter(
      (r) => r.checkIn === todayStr && ['pending', 'confirmed'].includes(r.status)
    );
    const unpaidCount = invoices.filter((i) => i.balanceDue > 0).length;
    return { checkInsToday, unpaidCount, recentLogs: activityLogs.slice(0, 5) };
  }, [activityLogs, invoices, reservations, todayStr]);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F5EF] dark:bg-[#101B2D] text-sm">
        Loading hotel operations console...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/portal/login" replace />;
  }

  if (!isStaff) {
    return <Navigate to="/guest" replace />;
  }

  const handleOpenPrint = (
    invoice: Invoice,
    formatMode: 'a4' | 'thermal',
    focusedPayment: Payment | null = null
  ) => {
    setPrintRequest({ invoice, formatMode, focusedPayment });
  };

  const handleJumpToPayment = (invoiceId: string) => {
    const canPay = allowedModules.some((m) => m.id === 'payments');
    if (canPay) {
      setJumpInvoiceId(invoiceId);
      setActiveModule('payments');
    } else {
      setActiveModule('invoices');
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F8F5EF] dark:bg-[#101B2D] text-[#101B2D] dark:text-[#F4F1EA]">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Collapsible 13-Module Sidebar */}
      <aside
        data-no-print="true"
        className={`no-print fixed lg:sticky top-0 left-0 z-50 h-screen w-68 shrink-0 bg-[#101B2D] text-[#F8F5EF] border-r border-white/10 flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
          <div>
            <Link to="/" className="font-display text-xl font-semibold tracking-wider text-white">
              {settings.hotelName}
            </Link>
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#C6A66B] mt-0.5">
              Operations Console
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 text-white/75"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {ADMIN_MODULES.map((mod) => {
            const permitted = mod.allowedRoles.includes(user.role);
            const { Icon } = mod;
            const active = activeModuleMeta.id === mod.id;
            return (
              <button
                key={mod.id}
                type="button"
                disabled={!permitted}
                onClick={() => {
                  setActiveModule(mod.id);
                  setSidebarOpen(false);
                }}
                title={
                  permitted
                    ? mod.label
                    : `Restricted for ${user.role.replace('_', ' ')}`
                }
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-medium text-left transition-colors ${
                  active
                    ? 'bg-[#C6A66B] text-[#101B2D] font-semibold'
                    : permitted
                    ? 'text-white/80 hover:bg-white/10 hover:text-white'
                    : 'text-white/25 cursor-not-allowed'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{mod.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3 text-xs">
          <div>
            <p className="font-semibold text-white truncate">{user.displayName}</p>
            <p className="text-[#C6A66B] uppercase tracking-wider text-[11px]">
              {user.role.replace('_', ' ')}
            </p>
          </div>
          <div className="flex items-center justify-between gap-2">
            <Link
              to="/"
              className="inline-flex items-center gap-1 text-white/75 hover:text-white"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Public Site</span>
            </Link>
            <button
              type="button"
              onClick={() => logout()}
              className="inline-flex items-center gap-1 text-white/75 hover:text-red-300"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Operations Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Utility Header */}
        <header
          data-no-print="true"
          className="no-print sticky top-0 z-30 bg-white/95 dark:bg-[#171A21]/95 backdrop-blur-md border-b border-[#101B2D]/10 dark:border-white/10 px-4 sm:px-8 h-16 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-2 rounded-lg border border-[#101B2D]/15 dark:border-white/15"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="font-display text-xl sm:text-2xl font-semibold truncate">
              {activeModuleMeta.label.replace(/^\d+\.\s*/, '')}
            </h1>
          </div>

          {/* Global Search Input */}
          <div className="relative hidden md:block w-80 lg:w-96">
            <Search className="w-4 h-4 text-[#8B9099] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Global search: booking ref, guest, room, invoice..."
              className="w-full pl-9 pr-8 py-2 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-xs focus:outline-none focus:border-[#C6A66B]"
            />
            {globalSearch && (
              <button
                type="button"
                onClick={() => setGlobalSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8B9099]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {globalResults && (
              <div className="absolute left-0 right-0 mt-2 rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/15 dark:border-white/15 shadow-xl p-4 space-y-3 text-xs z-50 max-h-96 overflow-y-auto">
                <div>
                  <p className="font-semibold uppercase tracking-wider text-[#9A7B3E] dark:text-[#C6A66B] mb-1">
                    Reservations ({globalResults.reservations.length})
                  </p>
                  {globalResults.reservations.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        setActiveModule('reservations');
                        setGlobalSearch('');
                      }}
                      className="w-full text-left py-1.5 px-2 rounded hover:bg-[#F8F5EF] dark:hover:bg-[#101B2D] flex justify-between"
                    >
                      <span>
                        {r.bookingRef} · {r.guestName}
                      </span>
                      <span>Rm {r.roomNumber}</span>
                    </button>
                  ))}
                </div>
                <div>
                  <p className="font-semibold uppercase tracking-wider text-[#9A7B3E] dark:text-[#C6A66B] mb-1">
                    Invoices ({globalResults.invoices.length})
                  </p>
                  {globalResults.invoices.map((inv) => (
                    <button
                      key={inv.id}
                      type="button"
                      onClick={() => {
                        setActiveModule('invoices');
                        setGlobalSearch('');
                      }}
                      className="w-full text-left py-1.5 px-2 rounded hover:bg-[#F8F5EF] dark:hover:bg-[#101B2D] flex justify-between"
                    >
                      <span>
                        {inv.invoiceNumber} · {inv.guestName}
                      </span>
                      <span>{inv.paymentStatus}</span>
                    </button>
                  ))}
                </div>
                <div>
                  <p className="font-semibold uppercase tracking-wider text-[#9A7B3E] dark:text-[#C6A66B] mb-1">
                    Rooms &amp; Guests ({globalResults.rooms.length + globalResults.guests.length})
                  </p>
                  {globalResults.rooms.map((rm) => (
                    <button
                      key={rm.id}
                      type="button"
                      onClick={() => {
                        setActiveModule('rooms');
                        setGlobalSearch('');
                      }}
                      className="w-full text-left py-1.5 px-2 rounded hover:bg-[#F8F5EF] dark:hover:bg-[#101B2D]"
                    >
                      Room {rm.roomNumber} — {rm.title}
                    </button>
                  ))}
                  {globalResults.guests.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        setActiveModule('guests');
                        setGlobalSearch('');
                      }}
                      className="w-full text-left py-1.5 px-2 rounded hover:bg-[#F8F5EF] dark:hover:bg-[#101B2D]"
                    >
                      {g.firstName} {g.lastName} ({g.email})
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {authMode === 'demo' && (
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-[#9A7B3E] dark:text-[#C6A66B]">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Demo Mode</span>
              </span>
            )}

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotificationsOpen((v) => !v)}
                aria-label="Operations notifications"
                className="relative p-2 rounded-lg border border-[#101B2D]/15 dark:border-white/15 hover:border-[#C6A66B]"
              >
                <Bell className="w-4 h-4" />
                {(notificationItems.checkInsToday.length > 0 ||
                  notificationItems.unpaidCount > 0) && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#C6A66B]" />
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/15 dark:border-white/15 shadow-xl p-4 space-y-3 text-xs z-50">
                  <div className="flex items-center justify-between border-b border-[#101B2D]/10 dark:border-white/10 pb-2">
                    <span className="font-semibold uppercase tracking-wider">
                      Front Desk Alerts
                    </span>
                    <button type="button" onClick={() => setNotificationsOpen(false)}>
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p>
                    <strong>{notificationItems.checkInsToday.length}</strong> arrivals scheduled today ({todayStr})
                  </p>
                  <p>
                    <strong>{notificationItems.unpaidCount}</strong> folios carrying open balances
                  </p>
                  <div className="pt-2 border-t border-[#101B2D]/10 dark:border-white/10 space-y-2">
                    <p className="font-semibold text-[#9A7B3E] dark:text-[#C6A66B]">Recent Logs</p>
                    {notificationItems.recentLogs.map((log) => (
                      <p key={log.id} className="text-[#5C6470] dark:text-[#A0A6B1]">
                        {log.summary}
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-lg border border-[#101B2D]/15 dark:border-white/15 hover:border-[#C6A66B]"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Active Module Viewport */}
        <main className="flex-1 p-4 sm:p-8 max-w-[1440px] w-full mx-auto">
          {activeModuleMeta.id === 'overview' && (
            <AdminOverviewSection
              onNavigateModule={(id) => setActiveModule(id as AdminModuleId)}
            />
          )}
          {activeModuleMeta.id === 'reservations' && (
            <AdminReservationsSection
              onOpenPrint={(inv, fmt) => handleOpenPrint(inv, fmt)}
              onJumpToPayment={handleJumpToPayment}
            />
          )}
          {activeModuleMeta.id === 'rooms' && <AdminRoomsSection />}
          {activeModuleMeta.id === 'guests' && <AdminGuestsSection />}
          {activeModuleMeta.id === 'payments' && (
            <AdminPaymentsSection
              preselectedInvoiceId={jumpInvoiceId}
              onOpenPrint={handleOpenPrint}
            />
          )}
          {activeModuleMeta.id === 'invoices' && (
            <AdminInvoicesSection onOpenPrint={(inv, fmt) => handleOpenPrint(inv, fmt)} />
          )}
          {activeModuleMeta.id === 'restaurant' && <AdminRestaurantSection />}
          {activeModuleMeta.id === 'staff' && <AdminStaffSection />}
          {activeModuleMeta.id === 'offers' && <AdminOffersSection />}
          {activeModuleMeta.id === 'reviews' && <AdminReviewsSection />}
          {activeModuleMeta.id === 'reports' && <AdminReportsSection />}
          {activeModuleMeta.id === 'content' && <AdminContentSection />}
          {activeModuleMeta.id === 'settings' && <AdminSettingsSection />}
        </main>
      </div>

      {printRequest && (
        <PrintModal
          invoice={printRequest.invoice}
          items={invoiceItems.filter((it) => it.invoiceId === printRequest.invoice.id)}
          payments={payments.filter((p) => p.invoiceId === printRequest.invoice.id)}
          settings={settings}
          initialFormat={printRequest.formatMode}
          focusedPayment={printRequest.focusedPayment}
          onClose={() => setPrintRequest(null)}
        />
      )}
    </div>
  );
};
