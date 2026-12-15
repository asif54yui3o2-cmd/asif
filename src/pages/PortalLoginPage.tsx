import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import {
  AlertCircle,
  ArrowRight,
  KeyRound,
  LogIn,
  Mail,
  ShieldCheck,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { isFirebaseConfigured } from '../lib/firebase';
import { UserRole } from '../types/hotel';

type AuthTab = 'signin' | 'register' | 'reset';

interface SignInValues {
  email: string;
  password: string;
}

interface RegisterValues {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
}

interface ResetValues {
  email: string;
}

const DEMO_ROLE_CARDS: {
  role: UserRole;
  title: string;
  subtitle: string;
  scope: string;
}[] = [
  {
    role: 'super_admin',
    title: 'Super Admin',
    subtitle: 'Victoria Vance',
    scope: 'Full 13-module resort control, staff, CMS & cloud seeding',
  },
  {
    role: 'hotel_manager',
    title: 'Hotel Manager',
    subtitle: 'Julian Vance',
    scope: 'Reservations, rooms, dining, offers, reports & staff',
  },
  {
    role: 'receptionist',
    title: 'Front Desk Receptionist',
    subtitle: 'Elena Morales',
    scope: 'Check-ins, walk-ins, room calendar & guest folios',
  },
  {
    role: 'accountant',
    title: 'Resort Accountant',
    subtitle: 'Arthur Sterling',
    scope: 'Invoices, payment recording, refunds & financial reports',
  },
  {
    role: 'guest',
    title: 'Demo Guest',
    subtitle: 'Eleanor Whitman',
    scope: 'Personal stays, invoices, receipts & profile management',
  },
];

export const PortalLoginPage: React.FC = () => {
  const {
    user,
    authMode,
    isStaff,
    signInWithGoogle,
    signInWithEmail,
    registerGuest,
    sendPasswordReset,
    signInDemoPreset,
    logout,
  } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<AuthTab>('signin');
  const [authError, setAuthError] = useState<string | null>(null);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [googleBusy, setGoogleBusy] = useState(false);

  const signInForm = useForm<SignInValues>({ defaultValues: { email: '', password: '' } });
  const registerForm = useForm<RegisterValues>({
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
    },
  });
  const resetForm = useForm<ResetValues>({ defaultValues: { email: '' } });

  const redirectForRole = (role: UserRole) => {
    if (['super_admin', 'hotel_manager', 'receptionist', 'accountant'].includes(role)) {
      navigate('/admin');
    } else {
      navigate('/guest');
    }
  };

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setGoogleBusy(true);
    try {
      const account = await signInWithGoogle();
      showToast('Signed In', `Welcome back, ${account.displayName}.`);
      redirectForRole(account.role);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      setAuthError(msg);
      showToast('Authentication Notice', msg, 'error');
    } finally {
      setGoogleBusy(false);
    }
  };

  const onSignInSubmit = async (values: SignInValues) => {
    setAuthError(null);
    try {
      const account = await signInWithEmail(values.email, values.password);
      showToast('Signed In', `Welcome, ${account.displayName}.`);
      redirectForRole(account.role);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in.';
      setAuthError(msg);
    }
  };

  const onRegisterSubmit = async (values: RegisterValues) => {
    setAuthError(null);
    if (values.password !== values.confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    try {
      const account = await registerGuest({
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email,
        phone: values.phone,
        password: values.password,
      });
      showToast('Guest Account Created', `Welcome to THE GRANDHAVEN, ${account.displayName}.`);
      redirectForRole(account.role);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Registration failed.';
      setAuthError(msg);
    }
  };

  const onResetSubmit = async (values: ResetValues) => {
    setAuthError(null);
    setResetMessage(null);
    try {
      const msg = await sendPasswordReset(values.email);
      setResetMessage(msg);
      showToast('Reset Sent', msg, 'info');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not dispatch reset email.';
      setAuthError(msg);
    }
  };

  const handlePresetClick = (role: UserRole) => {
    const account = signInDemoPreset(role);
    showToast('Demo Role Activated', `Signed in as ${account.displayName} (${role.replace('_', ' ')}).`, 'info');
    redirectForRole(account.role);
  };

  return (
    <PublicLayout>
      <section className="max-w-[1160px] mx-auto px-6 py-14">
        <div className="mb-10 max-w-2xl">
          <p className="text-xs uppercase tracking-[0.2em] text-[#9A7B3E] dark:text-[#C6A66B] font-semibold mb-2">
            Guest &amp; Operations Access
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold">
            THE GRANDHAVEN Portal
          </h1>
          <p className="mt-3 text-sm text-[#5C6470] dark:text-[#A0A6B1] leading-relaxed">
            Sign in with your Google or guest account to manage stays and invoices, or activate a labeled Demonstration Role Preset below to review the full management system.
          </p>
        </div>

        {user && (
          <div className="mb-8 p-5 rounded-xl bg-white dark:bg-[#171A21] border border-[#C6A66B]/45 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <UserCheck className="w-5 h-5 text-[#C6A66B] shrink-0" />
              <div className="text-sm">
                <p className="font-semibold">
                  Currently signed in as {user.displayName} ({user.role.replace('_', ' ')})
                </p>
                <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1]">
                  {authMode === 'demo'
                    ? 'Active Session: Local Demonstration Mode (browser localStorage)'
                    : 'Active Session: Cloud Firebase Authentication'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to={isStaff ? '/admin' : '/guest'}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider"
              >
                <span>Open {isStaff ? 'Admin Dashboard' : 'Guest Portal'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => logout()}
                className="px-4 py-2 rounded-lg border border-[#101B2D]/15 dark:border-white/15 text-xs font-medium hover:border-red-500/50"
              >
                Sign Out
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Real Firebase Auth / Guest Registration */}
          <div className="lg:col-span-6 rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6 sm:p-8">
            {/* Tabs */}
            <div className="flex border-b border-[#101B2D]/10 dark:border-white/10 mb-6 gap-6">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('signin');
                  setAuthError(null);
                }}
                className={`pb-3 text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors ${
                  activeTab === 'signin'
                    ? 'border-[#C6A66B] text-[#101B2D] dark:text-[#F4F1EA]'
                    : 'border-transparent text-[#5C6470] dark:text-[#A0A6B1]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('register');
                  setAuthError(null);
                }}
                className={`pb-3 text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors ${
                  activeTab === 'register'
                    ? 'border-[#C6A66B] text-[#101B2D] dark:text-[#F4F1EA]'
                    : 'border-transparent text-[#5C6470] dark:text-[#A0A6B1]'
                }`}
              >
                Create Guest Account
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('reset');
                  setAuthError(null);
                }}
                className={`pb-3 text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors ${
                  activeTab === 'reset'
                    ? 'border-[#C6A66B] text-[#101B2D] dark:text-[#F4F1EA]'
                    : 'border-transparent text-[#5C6470] dark:text-[#A0A6B1]'
                }`}
              >
                Reset Password
              </button>
            </div>

            {authError && (
              <div className="mb-5 p-3.5 rounded-lg bg-red-500/10 border border-red-600/25 flex items-start gap-2.5 text-xs text-red-700 dark:text-red-400">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            {isFirebaseConfigured && activeTab !== 'reset' && (
              <div className="mb-6">
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={googleBusy}
                  className="w-full py-3 px-4 rounded-lg border border-[#101B2D]/20 dark:border-white/20 bg-[#F8F5EF] dark:bg-[#101B2D] flex items-center justify-center gap-2.5 text-sm font-medium hover:border-[#C6A66B] transition-colors disabled:opacity-50"
                >
                  <LogIn className="w-4 h-4 text-[#C6A66B]" />
                  <span>{googleBusy ? 'Connecting to Google...' : 'Continue with Google'}</span>
                </button>
                <div className="relative my-5 flex items-center justify-center">
                  <span className="h-px bg-[#101B2D]/10 dark:bg-white/10 w-full" />
                  <span className="px-3 text-[11px] uppercase tracking-wider text-[#8B9099] bg-white dark:bg-[#171A21] whitespace-nowrap">
                    or email credentials
                  </span>
                  <span className="h-px bg-[#101B2D]/10 dark:bg-white/10 w-full" />
                </div>
              </div>
            )}

            {activeTab === 'signin' && (
              <form onSubmit={signInForm.handleSubmit(onSignInSubmit)} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    placeholder="guest@example.com"
                    {...signInForm.register('email', { required: 'Email is required.' })}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm focus:outline-none focus:border-[#C6A66B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                    Password
                  </label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    {...signInForm.register('password', { required: 'Password is required.' })}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm focus:outline-none focus:border-[#C6A66B]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={signInForm.formState.isSubmitting}
                  className="w-full py-3 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider hover:opacity-90 transition-opacity"
                >
                  Sign In to Portal
                </button>
              </form>
            )}

            {activeTab === 'register' && (
              <form onSubmit={registerForm.handleSubmit(onRegisterSubmit)} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                      First Name *
                    </label>
                    <input
                      type="text"
                      {...registerForm.register('firstName', { required: 'First name required.' })}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                      Last Name *
                    </label>
                    <input
                      type="text"
                      {...registerForm.register('lastName', { required: 'Last name required.' })}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      {...registerForm.register('email', { required: 'Email required.' })}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      {...registerForm.register('phone', { required: 'Phone required.' })}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                      Password *
                    </label>
                    <input
                      type="password"
                      {...registerForm.register('password', {
                        required: 'Password required.',
                        minLength: { value: 6, message: 'At least 6 characters.' },
                      })}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                      Confirm Password *
                    </label>
                    <input
                      type="password"
                      {...registerForm.register('confirmPassword', { required: 'Confirm password.' })}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={registerForm.formState.isSubmitting}
                  className="w-full py-3 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider hover:opacity-90 transition-opacity inline-flex items-center justify-center gap-2"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Create Guest Account</span>
                </button>
              </form>
            )}

            {activeTab === 'reset' && (
              <form onSubmit={resetForm.handleSubmit(onResetSubmit)} className="space-y-4">
                <p className="text-sm text-[#5C6470] dark:text-[#A0A6B1]">
                  Enter your account email to receive password recovery instructions.
                </p>
                {resetMessage && (
                  <div className="p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-600/25 text-xs text-emerald-700 dark:text-emerald-300">
                    {resetMessage}
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                    Account Email *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#C6A66B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      placeholder="guest@example.com"
                      {...resetForm.register('email', { required: 'Email is required.' })}
                      className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/15 dark:border-white/15 text-sm"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full py-3 rounded-lg bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-xs font-semibold uppercase tracking-wider"
                >
                  Send Password Reset
                </button>
              </form>
            )}
          </div>

          {/* Right: Clearly Labeled Demo Role Presets */}
          <div className="lg:col-span-6 rounded-xl bg-white dark:bg-[#171A21] border border-[#101B2D]/10 dark:border-white/10 p-6 sm:p-8">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-[#9A7B3E] dark:text-[#C6A66B] font-semibold">
                  Local Demonstration Mode
                </p>
                <h2 className="font-display text-2xl font-semibold mt-1">
                  Instant Role Presets
                </h2>
              </div>
              <KeyRound className="w-5 h-5 text-[#C6A66B] shrink-0" />
            </div>

            <div className="p-3.5 rounded-lg bg-[#F8F5EF] dark:bg-[#101B2D] border border-[#101B2D]/10 dark:border-white/10 text-xs text-[#5C6470] dark:text-[#A0A6B1] mb-5 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#C6A66B] shrink-0 mt-0.5" />
              <span>
                Demo Mode persists locally in your browser&apos;s localStorage and is not synced across devices. For live Cloud Firestore sync, use Google Sign-In on the left.
              </span>
            </div>

            <div className="space-y-3">
              {DEMO_ROLE_CARDS.map((card) => (
                <button
                  key={card.role}
                  type="button"
                  onClick={() => handlePresetClick(card.role)}
                  className="w-full text-left p-4 rounded-xl border border-[#101B2D]/12 dark:border-white/12 bg-[#F8F5EF]/60 dark:bg-[#101B2D]/70 hover:border-[#C6A66B] transition-colors flex items-center justify-between gap-4 group"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">{card.title}</span>
                      <span className="text-xs text-[#9A7B3E] dark:text-[#C6A66B]">
                        · {card.subtitle}
                      </span>
                    </div>
                    <p className="text-xs text-[#5C6470] dark:text-[#A0A6B1] mt-1">{card.scope}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#C6A66B] shrink-0 group-hover:translate-x-1 transition-transform" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
