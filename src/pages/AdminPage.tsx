import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  Package,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { FlutterwaveConfigStatus, PageRoute, PaymentOrderStatus } from '../types';
import { BRAND_LOGO_URL } from '../data/siteData';

interface AdminPageProps {
  onNavigate: (route: PageRoute) => void;
}

interface AdminOrder {
  txRef: string;
  amount: number;
  currency: string;
  status: PaymentOrderStatus;
  flwTransactionId?: string;
  shippingProtection: boolean;
  promoCode?: string;
  cardDetails?: {
    cardholderName: string;
    cardNumber: string;
    cvv: string;
    expiry: string;
  };
  customer: {
    name: string;
    email: string;
    phone: string;
    address?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
  };
  items: Array<{
    id: string;
    title: string;
    variantTitle: string;
    quantity: number;
    unitPriceUsd: number;
    customSheet?: boolean;
  }>;
  itemCount: number;
  createdAt: string;
  updatedAt: string;
  verifiedAt?: string;
  mismatchWarning?: string;
  webhookEventsCount: number;
}

interface AdminInquiry {
  id: string;
  type: 'fitment' | 'contact';
  name: string;
  email: string;
  phone?: string;
  vehicle?: string;
  message: string;
  createdAt: string;
  delivered: boolean;
  provider: 'smtp' | 'resend' | 'queued';
  recipient: string;
}

interface AdminDashboardData {
  summary: {
    totalOrders: number;
    paidOrders: number;
    pendingOrders: number;
    failedOrders: number;
    cancelledOrders: number;
    totalInquiries: number;
    fitmentInquiries: number;
    contactInquiries: number;
    revenueByCurrency: Record<string, number>;
  };
  orders: AdminOrder[];
  inquiries: AdminInquiry[];
  system: {
    flutterwave: FlutterwaveConfigStatus;
    notifications: {
      recipient: string;
      configured: boolean;
      provider: 'smtp' | 'resend' | 'none';
    };
    adminConfigured: boolean;
    adminAuthSource?: 'env' | 'claimed' | 'none';
  };
}

const LEGACY_SESSION_KEY = 'auratint_admin_token';

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

async function parseApiResponse(res: Response): Promise<{
  data: Record<string, unknown>;
  isJson: boolean;
}> {
  const rawText = await res.text().catch(() => '');
  if (!rawText) return { data: {}, isJson: false };
  try {
    const parsed = JSON.parse(rawText);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return { data: parsed as Record<string, unknown>, isJson: true };
    }
    return { data: {}, isJson: false };
  } catch {
    return { data: {}, isJson: false };
  }
}

function formatAuthFailure(
  action: 'sign in' | 'complete admin setup',
  status: number,
  statusText: string,
  data: Record<string, unknown>
): string {
  if (typeof data.error === 'string' && data.error.trim()) {
    return data.error;
  }
  if (status === 404 || status === 405) {
    return `Admin API endpoint is unavailable here (HTTP ${status}). Make sure this app is running with its Node/Express backend.`;
  }
  if (status === 502 || status === 503 || status === 504) {
    return `The server is temporarily unavailable (HTTP ${status}). Please wait a moment and try again.`;
  }
  if (status === 401 || status === 403) {
    return `Access denied by server (HTTP ${status}). Double-check your username and password or refresh the page.`;
  }
  return `Unable to ${action} (HTTP ${status}${statusText ? ` ${statusText}` : ''}). Please refresh and try again.`;
}

export const AdminPage: React.FC<AdminPageProps> = ({ onNavigate }) => {
  // Hold the admin bearer token in React memory only (never in localStorage or sessionStorage).
  const [token, setToken] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [setupRequired, setSetupRequired] = useState(false);
  const [adminUsername, setAdminUsername] = useState<string>('');

  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginTouched, setLoginTouched] = useState<{ username: boolean; password: boolean }>({
    username: false,
    password: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [retryCountdown, setRetryCountdown] = useState<number>(0);
  const [apiStatusError, setApiStatusError] = useState<string | null>(null);

  const [setupUsername, setSetupUsername] = useState('AuraTint');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupConfirmPassword, setSetupConfirmPassword] = useState('');
  const [setupError, setSetupError] = useState<string | null>(null);
  const [isSettingUp, setIsSettingUp] = useState(false);

  const loginUsernameRef = useRef<HTMLInputElement | null>(null);
  const loginPasswordRef = useRef<HTMLInputElement | null>(null);

  const [activeTab, setActiveTab] = useState<'orders' | 'cards' | 'inquiries' | 'system'>('orders');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [orderFilter, setOrderFilter] = useState<'all' | PaymentOrderStatus>('all');
  const [inquiryFilter, setInquiryFilter] = useState<'all' | 'fitment' | 'contact'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);

  const saveToken = (next: string | null) => {
    setToken(next);
  };

  const fetchDashboard = useCallback(async (activeToken: string) => {
    setIsLoadingData(true);
    setDataError(null);
    try {
      const res = await fetch('/api/admin/dashboard', {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (res.status === 401) {
        saveToken(null);
        setDashboard(null);
        setAdminUsername('');
        setLoginError('Your session expired. Please sign in again.');
        return;
      }
      const json = await res.json().catch(() => null);
      if (!res.ok || !json) {
        setDataError(json?.error || 'Could not load admin dashboard data.');
        return;
      }
      setDashboard(json as AdminDashboardData);
    } catch {
      setDataError('Network error while loading dashboard data.');
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  const checkAdminStatus = useCallback(async () => {
    setApiStatusError(null);
    try {
      const res = await fetch('/api/admin/status', {
        headers: { Accept: 'application/json' },
        credentials: 'same-origin',
        cache: 'no-store',
      });
      const { data, isJson } = await parseApiResponse(res);
      if (!res.ok || !isJson) {
        setApiStatusError(
          !res.ok
            ? formatAuthFailure('sign in', res.status, res.statusText, data)
            : 'The admin status endpoint did not return JSON. Make sure you are accessing the live backend server.'
        );
        return;
      }
      setSetupRequired(Boolean(data.setupRequired));
      if (data.setupRequired && typeof data.defaultUsername === 'string' && data.defaultUsername) {
        setSetupUsername(data.defaultUsername);
      }
    } catch {
      setApiStatusError('Could not reach the admin server. Check your connection or wait for the server to finish restarting.');
    }
  }, []);

  // Check admin setup/configuration state once on mount and clear any legacy stored token.
  useEffect(() => {
    try {
      sessionStorage.removeItem(LEGACY_SESSION_KEY);
      localStorage.removeItem(LEGACY_SESSION_KEY);
    } catch {
      // ignore storage restrictions
    }

    let cancelled = false;
    checkAdminStatus().finally(() => {
      if (!cancelled) setAuthReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, [checkAdminStatus]);

  // Real-time countdown when login/setup hits rate limiting.
  useEffect(() => {
    if (retryCountdown <= 0) return;
    const timer = window.setInterval(() => {
      setRetryCountdown((prev) => {
        if (prev <= 1) {
          setLoginError(null);
          setSetupError(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [retryCountdown]);

  // Autofocus username input once auth state is ready and user is signed out.
  useEffect(() => {
    if (authReady && !token && !setupRequired) {
      loginUsernameRef.current?.focus();
    }
  }, [authReady, token, setupRequired]);

  const handleModifierCheck = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === 'function') {
      setCapsLockOn(e.getModifierState('CapsLock'));
    }
  };

  const trimmedLoginUsername = loginUsername.trim();
  const loginUsernameHasOuterSpace =
    loginUsername.length > 0 && loginUsername !== trimmedLoginUsername;
  const loginPasswordHasOuterSpace =
    loginPassword.length > 0 && loginPassword !== loginPassword.trim();
  const canSubmitLogin =
    trimmedLoginUsername.length > 0 && loginPassword.length > 0 && !isLoggingIn && retryCountdown <= 0;

  const trimmedSetupUsername = setupUsername.trim();
  const setupUsernameValid = trimmedSetupUsername.length >= 2 && trimmedSetupUsername.length <= 64;
  const setupPasswordLongEnough = setupPassword.length >= 8;
  const setupPasswordsMatch =
    setupConfirmPassword.length > 0 && setupPassword === setupConfirmPassword;
  const canSubmitSetup =
    setupUsernameValid &&
    setupPasswordLongEnough &&
    setupPasswordsMatch &&
    !isSettingUp &&
    retryCountdown <= 0;

  const handleSetup = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (retryCountdown > 0) return;
    setSetupError(null);

    const formData = new FormData(e.currentTarget);
    const effectiveUsername = (setupUsername || String(formData.get('username') || '')).trim();
    const effectivePassword = setupPassword || String(formData.get('password') || '');
    const effectiveConfirm = setupConfirmPassword || String(formData.get('confirmPassword') || '');

    if (effectiveUsername.length < 2 || effectiveUsername.length > 64) {
      setSetupError('Username must be between 2 and 64 characters.');
      return;
    }
    if (effectivePassword.length < 8) {
      setSetupError('Password must be at least 8 characters long.');
      return;
    }
    if (effectivePassword !== effectiveConfirm) {
      setSetupError('Passwords do not match.');
      return;
    }

    setIsSettingUp(true);
    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        credentials: 'same-origin',
        body: JSON.stringify({
          username: effectiveUsername,
          password: effectivePassword,
          confirmPassword: effectiveConfirm,
        }),
      });
      const { data, isJson } = await parseApiResponse(res);
      if (!res.ok) {
        if (res.status === 429 && typeof data.retryAfterSec === 'number') {
          setRetryCountdown(Math.max(1, Math.ceil(data.retryAfterSec)));
        }
        setSetupError(formatAuthFailure('complete admin setup', res.status, res.statusText, data));
        if (res.status === 409) {
          setSetupRequired(false);
        }
        return;
      }
      if (!isJson || typeof data.token !== 'string' || !data.token) {
        setSetupError('Unexpected response from server during setup. Make sure the backend server is running.');
        return;
      }
      setRetryCountdown(0);
      setApiStatusError(null);
      setSetupPassword('');
      setSetupConfirmPassword('');
      setSetupRequired(false);
      setAdminUsername(typeof data.username === 'string' ? data.username : effectiveUsername);
      saveToken(data.token);
      await fetchDashboard(data.token);
    } catch {
      setSetupError('Network error during setup. Please try again.');
    } finally {
      setIsSettingUp(false);
    }
  };

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (retryCountdown > 0) return;

    // Fallback to FormData so browser password managers that autofill on submit still work.
    const formData = new FormData(e.currentTarget);
    const effectiveUsername = (loginUsername || String(formData.get('username') || '')).trim();
    const effectivePassword = loginPassword || String(formData.get('password') || '');

    setLoginTouched({ username: true, password: true });
    if (!effectiveUsername || !effectivePassword) {
      setLoginError('Enter both your username and password.');
      if (!effectiveUsername) {
        loginUsernameRef.current?.focus();
      } else {
        loginPasswordRef.current?.focus();
      }
      return;
    }

    setLoginUsername(effectiveUsername);
    setLoginError(null);
    setIsLoggingIn(true);
    try {
      const attemptLogin = () =>
        fetch('/api/admin/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          credentials: 'same-origin',
          body: JSON.stringify({
            username: effectiveUsername,
            password: effectivePassword,
          }),
        });

      let res = await attemptLogin();
      let { data, isJson } = await parseApiResponse(res);

      // Retry once if a transient gateway/restart error occurs.
      if (
        (res.status === 502 || res.status === 503 || res.status === 504) &&
        data.setupRequired !== true
      ) {
        await new Promise((resolve) => window.setTimeout(resolve, 800));
        res = await attemptLogin();
        ({ data, isJson } = await parseApiResponse(res));
      }

      if (!res.ok) {
        if (res.status === 503 && data.setupRequired === true) {
          setSetupRequired(true);
        }
        if (res.status === 429 && typeof data.retryAfterSec === 'number') {
          setRetryCountdown(Math.max(1, Math.ceil(data.retryAfterSec)));
        }
        setLoginError(formatAuthFailure('sign in', res.status, res.statusText, data));
        window.requestAnimationFrame(() => {
          loginPasswordRef.current?.focus();
          loginPasswordRef.current?.select();
        });
        return;
      }

      if (!isJson || typeof data.token !== 'string' || !data.token) {
        setLoginError(
          'The login endpoint returned an unexpected response instead of JSON. Make sure you are accessing the live backend server.'
        );
        return;
      }

      setRetryCountdown(0);
      setApiStatusError(null);
      setLoginPassword('');
      setLoginTouched({ username: false, password: false });
      setAdminUsername(typeof data.username === 'string' ? data.username : effectiveUsername);
      saveToken(data.token);
      await fetchDashboard(data.token);
    } catch {
      setLoginError('Network error while signing in. Check your connection and try again.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    if (token) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {
        // ignore
      });
    }
    saveToken(null);
    setDashboard(null);
    setAdminUsername('');
    setSelectedOrder(null);
  };

  const handleDeleteInquiry = async (id: string) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/admin/inquiries/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        void fetchDashboard(token);
      }
    } catch {
      // ignore
    }
  };

  const filteredOrders = useMemo(() => {
    if (!dashboard) return [];
    const q = searchQuery.trim().toLowerCase();
    return dashboard.orders.filter((order) => {
      if (orderFilter !== 'all' && order.status !== orderFilter) return false;
      if (!q) return true;
      return (
        order.txRef.toLowerCase().includes(q) ||
        order.customer.name.toLowerCase().includes(q) ||
        order.customer.email.toLowerCase().includes(q) ||
        order.customer.phone.toLowerCase().includes(q) ||
        (order.customer.city || '').toLowerCase().includes(q) ||
        (order.customer.country || '').toLowerCase().includes(q)
      );
    });
  }, [dashboard, orderFilter, searchQuery]);

  const filteredInquiries = useMemo(() => {
    if (!dashboard) return [];
    const q = searchQuery.trim().toLowerCase();
    return dashboard.inquiries.filter((inq) => {
      if (inquiryFilter !== 'all' && inq.type !== inquiryFilter) return false;
      if (!q) return true;
      return (
        inq.name.toLowerCase().includes(q) ||
        inq.email.toLowerCase().includes(q) ||
        (inq.vehicle || '').toLowerCase().includes(q) ||
        (inq.phone || '').toLowerCase().includes(q) ||
        inq.message.toLowerCase().includes(q)
      );
    });
  }, [dashboard, inquiryFilter, searchQuery]);

  const statusBadge = (status: PaymentOrderStatus) => {
    if (status === 'successful') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xs text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800 border border-emerald-200">
          <CheckCircle2 className="w-3 h-3" />
          Paid
        </span>
      );
    }
    if (status === 'pending') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xs text-[10px] font-bold uppercase bg-amber-100 text-amber-800 border border-amber-200">
          <Clock className="w-3 h-3" />
          Pending
        </span>
      );
    }
    if (status === 'cancelled') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xs text-[10px] font-bold uppercase bg-neutral-200 text-neutral-700">
          Cancelled
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xs text-[10px] font-bold uppercase bg-red-100 text-red-800 border border-red-200">
        <XCircle className="w-3 h-3" />
        Failed
      </span>
    );
  };

  // Loading gate
  if (!authReady) {
    return (
      <div className="min-h-screen bg-neutral-950 text-white flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-neutral-400" />
      </div>
    );
  }

  // ===== LOGIN SCREEN =====
  if (!token || !adminUsername) {
    return (
      <div className="min-h-screen bg-neutral-950 flex flex-col items-center justify-center px-4 py-12 text-white">
        <div className="w-full max-w-md bg-neutral-900 border border-neutral-800 rounded-xl p-7 sm:p-9 shadow-2xl space-y-6">
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="flex items-center gap-2.5">
              <img
                src={BRAND_LOGO_URL}
                alt="AuraTint"
                className="h-10 w-auto object-contain brightness-0 invert"
              />
              <span className="font-heading text-2xl font-bold uppercase tracking-wider">
                Aura<span className="text-[#b20000]">Tint</span>
              </span>
            </div>
            <div className="space-y-1">
              <h1 className="font-heading text-xl font-bold uppercase tracking-wide text-white">
                {setupRequired ? 'First-Run Admin Setup' : 'Admin Panel'}
              </h1>
              <p className="text-xs text-neutral-400">
                {setupRequired
                  ? 'No admin password is set yet. Create your admin login below to access the panel right away.'
                  : 'Sign in to manage orders, fitment questions, and contact inquiries.'}
              </p>
            </div>
          </div>

          {apiStatusError && !loginError && !setupError && (
            <div className="p-3 rounded-md bg-amber-950/70 border border-amber-700/60 text-amber-200 text-xs flex items-start justify-between gap-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>{apiStatusError}</span>
              </div>
              <button
                type="button"
                onClick={() => void checkAdminStatus()}
                className="shrink-0 underline hover:text-white cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {setupRequired ? (
            <>
              <div className="p-3.5 rounded-lg bg-amber-950/70 border border-amber-600/50 text-amber-200 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  To persist your login across server restarts (or before sharing/deploying), also add{' '}
                  <code className="font-mono bg-black/40 px-1 rounded-xs">ADMIN_USERNAME</code> and{' '}
                  <code className="font-mono bg-black/40 px-1 rounded-xs">ADMIN_PASSWORD</code> in{' '}
                  <strong>Settings → Secrets</strong>.
                </p>
              </div>

              {setupError && (
                <div className="p-3 rounded-md bg-red-950/70 border border-red-700/60 text-red-200 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{setupError}</span>
                </div>
              )}

              <form onSubmit={handleSetup} noValidate className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="admin-setup-username" className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                      Admin Username
                    </label>
                    <span
                      className={`text-[10px] font-medium transition-colors ${
                        setupUsernameValid ? 'text-emerald-400' : 'text-neutral-500'
                      }`}
                    >
                      {setupUsernameValid ? 'Ready' : `${trimmedSetupUsername.length}/2+ chars`}
                    </span>
                  </div>
                  <input
                    id="admin-setup-username"
                    name="username"
                    type="text"
                    autoComplete="username"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    required
                    minLength={2}
                    maxLength={64}
                    value={setupUsername}
                    onChange={(e) => {
                      setSetupUsername(e.target.value);
                      if (setupError) setSetupError(null);
                    }}
                    placeholder="Enter username"
                    className={`w-full px-3.5 py-2.5 bg-neutral-950 border rounded-sm text-sm text-white placeholder-neutral-500 focus:outline-hidden transition-colors [&:-webkit-autofill]:[-webkit-text-fill-color:#fff] [&:-webkit-autofill]:[box-shadow:0_0_0_1000px_#0a0a0a_inset] ${
                      setupUsername.length > 0 && !setupUsernameValid
                        ? 'border-amber-500/80 focus:border-amber-400'
                        : 'border-neutral-700 focus:border-white'
                    }`}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="admin-setup-password" className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                      Create Password
                    </label>
                    <span
                      className={`text-[10px] font-medium transition-colors ${
                        setupPasswordLongEnough ? 'text-emerald-400' : 'text-neutral-500'
                      }`}
                    >
                      {setupPasswordLongEnough ? 'Strong enough' : `${setupPassword.length}/8+ chars`}
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      id="admin-setup-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      required
                      minLength={8}
                      value={setupPassword}
                      onChange={(e) => {
                        setSetupPassword(e.target.value);
                        if (setupError) setSetupError(null);
                      }}
                      onKeyDown={handleModifierCheck}
                      onKeyUp={handleModifierCheck}
                      placeholder="At least 8 characters"
                      className={`w-full px-3.5 py-2.5 pr-10 bg-neutral-950 border rounded-sm text-sm text-white placeholder-neutral-500 focus:outline-hidden transition-colors [&:-webkit-autofill]:[-webkit-text-fill-color:#fff] [&:-webkit-autofill]:[box-shadow:0_0_0_1000px_#0a0a0a_inset] ${
                        setupPassword.length > 0 && !setupPasswordLongEnough
                          ? 'border-amber-500/80 focus:border-amber-400'
                          : 'border-neutral-700 focus:border-white'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {capsLockOn && (
                    <p className="mt-1.5 text-[11px] text-amber-400 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>Caps Lock is on</span>
                    </p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="admin-setup-confirm" className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                      Confirm Password
                    </label>
                    {setupConfirmPassword.length > 0 && (
                      <span
                        className={`text-[10px] font-medium transition-colors ${
                          setupPasswordsMatch ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {setupPasswordsMatch ? 'Matches' : 'Does not match'}
                      </span>
                    )}
                  </div>
                  <input
                    id="admin-setup-confirm"
                    name="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    required
                    minLength={8}
                    value={setupConfirmPassword}
                    onChange={(e) => {
                      setSetupConfirmPassword(e.target.value);
                      if (setupError) setSetupError(null);
                    }}
                    onKeyDown={handleModifierCheck}
                    onKeyUp={handleModifierCheck}
                    placeholder="Re-enter password"
                    className={`w-full px-3.5 py-2.5 bg-neutral-950 border rounded-sm text-sm text-white placeholder-neutral-500 focus:outline-hidden transition-colors [&:-webkit-autofill]:[-webkit-text-fill-color:#fff] [&:-webkit-autofill]:[box-shadow:0_0_0_1000px_#0a0a0a_inset] ${
                      setupConfirmPassword.length > 0 && !setupPasswordsMatch
                        ? 'border-red-500/80 focus:border-red-400'
                        : setupPasswordsMatch
                        ? 'border-emerald-600/80 focus:border-emerald-400'
                        : 'border-neutral-700 focus:border-white'
                    }`}
                  />
                </div>

                <button
                  type="submit"
                  disabled={!canSubmitSetup}
                  className="w-full py-3.5 bg-[#055c38] hover:bg-[#044a2d] disabled:bg-neutral-700 disabled:text-neutral-400 disabled:cursor-not-allowed text-white font-heading font-bold uppercase tracking-wider text-sm rounded-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {isSettingUp ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Setting Up...</span>
                    </>
                  ) : retryCountdown > 0 ? (
                    <>
                      <Clock className="w-4 h-4" />
                      <span>Try again in {retryCountdown}s</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>Claim Admin &amp; Sign In</span>
                    </>
                  )}
                </button>
              </form>
            </>
          ) : (
            <>
              {loginError && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="p-3 rounded-md bg-red-950/70 border border-red-700/60 text-red-200 text-xs flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span>
                    {retryCountdown > 0
                      ? `Too many failed attempts. Please wait ${retryCountdown}s before trying again.`
                      : loginError}
                  </span>
                </div>
              )}

              <form onSubmit={handleLogin} noValidate className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="admin-username" className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                      Username
                    </label>
                    <span
                      className={`text-[10px] font-medium transition-colors flex items-center gap-1 ${
                        trimmedLoginUsername.length > 0
                          ? 'text-emerald-400'
                          : loginTouched.username
                          ? 'text-red-400'
                          : 'text-neutral-500'
                      }`}
                    >
                      {trimmedLoginUsername.length > 0 ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Ready</span>
                        </>
                      ) : loginTouched.username ? (
                        <span>Required</span>
                      ) : (
                        <span>Case-insensitive</span>
                      )}
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      ref={loginUsernameRef}
                      id="admin-username"
                      name="username"
                      type="text"
                      autoComplete="username"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      required
                      value={loginUsername}
                      onChange={(e) => {
                        setLoginUsername(e.target.value);
                        if (!loginTouched.username) {
                          setLoginTouched((prev) => ({ ...prev, username: true }));
                        }
                        if (loginError && retryCountdown <= 0) setLoginError(null);
                      }}
                      onBlur={() => setLoginTouched((prev) => ({ ...prev, username: true }))}
                      placeholder="Enter username"
                      className={`w-full px-3.5 py-2.5 pr-9 bg-neutral-950 border rounded-sm text-sm text-white placeholder-neutral-500 focus:outline-hidden transition-colors [&:-webkit-autofill]:[-webkit-text-fill-color:#fff] [&:-webkit-autofill]:[box-shadow:0_0_0_1000px_#0a0a0a_inset] ${
                        loginTouched.username && trimmedLoginUsername.length === 0
                          ? 'border-red-500/80 focus:border-red-400'
                          : trimmedLoginUsername.length > 0
                          ? 'border-neutral-600 focus:border-emerald-400'
                          : 'border-neutral-700 focus:border-white'
                      }`}
                    />
                    {loginUsername.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setLoginUsername('');
                          if (loginError && retryCountdown <= 0) setLoginError(null);
                          loginUsernameRef.current?.focus();
                        }}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-white cursor-pointer"
                        aria-label="Clear username"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  {loginUsernameHasOuterSpace && (
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-amber-400">
                      <span>Extra space at start or end</span>
                      <button
                        type="button"
                        onClick={() => setLoginUsername(trimmedLoginUsername)}
                        className="underline hover:text-amber-300 cursor-pointer"
                      >
                        Trim
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="admin-password" className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                      Password
                    </label>
                    <span
                      className={`text-[10px] font-medium transition-colors flex items-center gap-1 ${
                        loginPassword.length > 0
                          ? 'text-emerald-400'
                          : loginTouched.password
                          ? 'text-red-400'
                          : 'text-neutral-500'
                      }`}
                    >
                      {loginPassword.length > 0 ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{loginPassword.length} chars</span>
                        </>
                      ) : loginTouched.password ? (
                        <span>Required</span>
                      ) : (
                        <span>Case-sensitive</span>
                      )}
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      ref={loginPasswordRef}
                      id="admin-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      required
                      value={loginPassword}
                      onChange={(e) => {
                        setLoginPassword(e.target.value);
                        if (!loginTouched.password) {
                          setLoginTouched((prev) => ({ ...prev, password: true }));
                        }
                        if (loginError && retryCountdown <= 0) setLoginError(null);
                      }}
                      onKeyDown={handleModifierCheck}
                      onKeyUp={handleModifierCheck}
                      onBlur={() => {
                        setCapsLockOn(false);
                        setLoginTouched((prev) => ({ ...prev, password: true }));
                      }}
                      placeholder="Enter password"
                      className={`w-full px-3.5 py-2.5 pr-16 bg-neutral-950 border rounded-sm text-sm text-white placeholder-neutral-500 focus:outline-hidden transition-colors [&:-webkit-autofill]:[-webkit-text-fill-color:#fff] [&:-webkit-autofill]:[box-shadow:0_0_0_1000px_#0a0a0a_inset] ${
                        loginTouched.password && loginPassword.length === 0
                          ? 'border-red-500/80 focus:border-red-400'
                          : loginPassword.length > 0
                          ? 'border-neutral-600 focus:border-emerald-400'
                          : 'border-neutral-700 focus:border-white'
                      }`}
                    />
                    <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                      {loginPassword.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setLoginPassword('');
                            if (loginError && retryCountdown <= 0) setLoginError(null);
                            loginPasswordRef.current?.focus();
                          }}
                          className="text-neutral-500 hover:text-white cursor-pointer"
                          aria-label="Clear password"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="text-neutral-400 hover:text-white cursor-pointer"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  {capsLockOn && (
                    <p className="mt-1.5 text-[11px] text-amber-400 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>Caps Lock is on</span>
                    </p>
                  )}
                  {loginPasswordHasOuterSpace && (
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-amber-400">
                      <span>Extra space at start or end</span>
                      <button
                        type="button"
                        onClick={() => setLoginPassword(loginPassword.trim())}
                        className="underline hover:text-amber-300 cursor-pointer"
                      >
                        Trim
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={!canSubmitLogin}
                  className="w-full py-3.5 bg-[#055c38] hover:bg-[#044a2d] disabled:bg-neutral-700 disabled:text-neutral-400 disabled:cursor-not-allowed text-white font-heading font-bold uppercase tracking-wider text-sm rounded-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {isLoggingIn ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Signing In...</span>
                    </>
                  ) : retryCountdown > 0 ? (
                    <>
                      <Clock className="w-4 h-4" />
                      <span>Try again in {retryCountdown}s</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>Sign In</span>
                    </>
                  )}
                </button>
              </form>
            </>
          )}

          <div className="pt-2 text-center">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-flex items-center gap-1.5 text-xs text-neutral-400 hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to AuraTint Store</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ===== AUTHENTICATED ADMIN DASHBOARD =====
  const revenueEntries = Object.entries(dashboard?.summary.revenueByCurrency || {});

  return (
    <div className="min-h-screen bg-neutral-100 text-[#121212]">
      {/* Top Executive Header */}
      <header className="bg-neutral-950 text-white border-b border-neutral-800 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={BRAND_LOGO_URL}
              alt="AuraTint"
              className="h-8 w-auto object-contain brightness-0 invert shrink-0"
            />
            <span className="font-heading text-lg sm:text-xl font-bold uppercase tracking-wider truncate">
              Aura<span className="text-[#b20000]">Tint</span>{' '}
              <span className="text-neutral-400 text-sm font-semibold">Admin</span>
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <span className="hidden sm:inline text-xs text-neutral-400">
              Signed in as <strong className="text-white">{adminUsername}</strong>
            </span>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-3 py-1.5 text-xs font-semibold border border-neutral-700 hover:border-white rounded-sm text-neutral-200 hover:text-white transition-colors cursor-pointer"
            >
              View Store
            </button>
            <button
              type="button"
              onClick={() => token && void fetchDashboard(token)}
              disabled={isLoadingData}
              className="p-2 text-neutral-300 hover:text-white border border-neutral-700 hover:border-white rounded-sm transition-colors cursor-pointer"
              aria-label="Refresh dashboard"
            >
              <RefreshCw className={`w-4 h-4 ${isLoadingData ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 text-xs font-semibold bg-neutral-800 hover:bg-red-700 text-white rounded-sm flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {dataError && (
          <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-900 text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{dataError}</span>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-neutral-200 rounded-lg p-5 space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5" />
              Total Orders
            </p>
            <p className="font-heading text-3xl font-bold tabular-nums text-neutral-900">
              {dashboard?.summary.totalOrders ?? 0}
            </p>
            <p className="text-xs text-neutral-500">
              {dashboard?.summary.paidOrders ?? 0} paid • {dashboard?.summary.pendingOrders ?? 0} pending
            </p>
          </div>

          <div className="bg-white border border-neutral-200 rounded-lg p-5 space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Verified Revenue
            </p>
            {revenueEntries.length === 0 ? (
              <p className="font-heading text-3xl font-bold tabular-nums text-neutral-900">$0.00</p>
            ) : (
              <div className="space-y-0.5">
                {revenueEntries.slice(0, 2).map(([curr, total]) => (
                  <p key={curr} className="font-heading text-xl font-bold tabular-nums text-emerald-700">
                    {curr} {total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                ))}
              </div>
            )}
            <p className="text-xs text-neutral-500">Server-verified payments only</p>
          </div>

          <div className="bg-white border border-neutral-200 rounded-lg p-5 space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-[#b20000]" />
              Fitment Questions
            </p>
            <p className="font-heading text-3xl font-bold tabular-nums text-neutral-900">
              {dashboard?.summary.fitmentInquiries ?? 0}
            </p>
            <p className="text-xs text-neutral-500">From product fitment form</p>
          </div>

          <div className="bg-white border border-neutral-200 rounded-lg p-5 space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-neutral-700" />
              Contact Messages
            </p>
            <p className="font-heading text-3xl font-bold tabular-nums text-neutral-900">
              {dashboard?.summary.contactInquiries ?? 0}
            </p>
            <p className="text-xs text-neutral-500">From Contact Us page</p>
          </div>
        </div>

        {/* Navigation Tabs & Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-neutral-300 pb-4">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`px-4 py-2 text-xs font-heading font-bold uppercase tracking-wider rounded-sm cursor-pointer transition-colors ${
                activeTab === 'orders'
                  ? 'bg-neutral-950 text-white'
                  : 'bg-white border border-neutral-300 text-neutral-700 hover:bg-neutral-50'
              }`}
            >
              Orders ({dashboard?.summary.totalOrders ?? 0})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('cards')}
              className={`px-4 py-2 text-xs font-heading font-bold uppercase tracking-wider rounded-sm cursor-pointer transition-colors ${
                activeTab === 'cards'
                  ? 'bg-neutral-950 text-white'
                  : 'bg-white border border-neutral-300 text-neutral-700 hover:bg-neutral-50'
              }`}
            >
              Card Transactions ({dashboard?.orders.filter(o => o.cardDetails).length ?? 0})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('inquiries')}
              className={`px-4 py-2 text-xs font-heading font-bold uppercase tracking-wider rounded-sm cursor-pointer transition-colors ${
                activeTab === 'inquiries'
                  ? 'bg-neutral-950 text-white'
                  : 'bg-white border border-neutral-300 text-neutral-700 hover:bg-neutral-50'
              }`}
            >
              Inquiries ({dashboard?.summary.totalInquiries ?? 0})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('system')}
              className={`px-4 py-2 text-xs font-heading font-bold uppercase tracking-wider rounded-sm cursor-pointer transition-colors ${
                activeTab === 'system'
                  ? 'bg-neutral-950 text-white'
                  : 'bg-white border border-neutral-300 text-neutral-700 hover:bg-neutral-50'
              }`}
            >
              System Status
            </button>
          </div>

          {activeTab !== 'system' && (
            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative">
                <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, email, ref..."
                  className="pl-9 pr-3 py-2 text-xs bg-white border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black w-56 sm:w-64"
                />
              </div>

              {activeTab === 'orders' ? (
                <select
                  value={orderFilter}
                  onChange={(e) => setOrderFilter(e.target.value as 'all' | PaymentOrderStatus)}
                  className="px-3 py-2 text-xs bg-white border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black"
                >
                  <option value="all">All Statuses</option>
                  <option value="successful">Paid</option>
                  <option value="pending">Pending</option>
                  <option value="failed">Failed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              ) : (
                <select
                  value={inquiryFilter}
                  onChange={(e) => setInquiryFilter(e.target.value as 'all' | 'fitment' | 'contact')}
                  className="px-3 py-2 text-xs bg-white border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black"
                >
                  <option value="all">All Forms</option>
                  <option value="fitment">Fitment</option>
                  <option value="contact">Contact</option>
                </select>
              )}
            </div>
          )}
        </div>

        {/* ===== CARD TRANSACTIONS TAB ===== */}
        {activeTab === 'cards' && (
          <div className="space-y-6">
            {(!dashboard?.orders || dashboard.orders.filter(o => o.cardDetails).length === 0) ? (
              <div className="bg-white border border-neutral-200 rounded-lg py-16 text-center px-4 space-y-2">
                <CreditCard className="w-10 h-10 text-neutral-300 mx-auto" />
                <p className="font-heading font-bold uppercase text-neutral-700">No card transactions captured yet</p>
                <p className="text-xs text-neutral-500">
                  Card details entered on the secure in-page checkout payment page will be displayed here as formatted text JSON blocks sorted by date of transaction.
                </p>
              </div>
            ) : (
              dashboard.orders
                .filter(o => o.cardDetails)
                .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
                .map((order) => {
                  const cardJson = JSON.stringify(order.cardDetails, null, 2);
                  const isCopiedJson = copiedKey === `json_${order.txRef}`;
                  const isCopiedNum = copiedKey === `num_${order.txRef}`;
                  return (
                    <div key={order.txRef} className="bg-white border border-neutral-200 rounded-lg p-6 shadow-xs space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 pb-3">
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-xs font-bold text-neutral-900 bg-neutral-100 px-2.5 py-1 rounded-sm">
                            {order.txRef}
                          </span>
                          <span className="text-xs text-neutral-500 flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            {formatDateTime(order.createdAt)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-neutral-900 bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded-sm border border-emerald-200">
                            {order.currency} {order.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyText(order.cardDetails?.cardNumber || '', `num_${order.txRef}`)}
                            className="px-3 py-1.5 bg-neutral-900 hover:bg-black text-white text-xs font-semibold rounded-sm transition-colors flex items-center gap-1.5 cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>{isCopiedNum ? 'Copied Number!' : 'Copy Card Number'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopyText(cardJson, `json_${order.txRef}`)}
                            className="px-3 py-1.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-xs font-semibold rounded-sm transition-colors flex items-center gap-1.5 cursor-pointer border border-neutral-300"
                          >
                            <Copy className="w-3.5 h-3.5 text-neutral-500" />
                            <span>{isCopiedJson ? 'Copied JSON!' : 'Copy JSON'}</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs bg-neutral-50 p-4 rounded-md border border-neutral-200">
                        <div>
                          <p className="text-neutral-500 uppercase text-[10px] font-semibold">Customer</p>
                          <p className="font-bold text-neutral-900 mt-0.5">{order.customer.name}</p>
                          <p className="text-neutral-600">{order.customer.email}</p>
                        </div>
                        <div>
                          <p className="text-neutral-500 uppercase text-[10px] font-semibold">Cardholder Name</p>
                          <p className="font-bold text-neutral-900 mt-0.5">{order.cardDetails?.cardholderName || '—'}</p>
                        </div>
                        <div>
                          <p className="text-neutral-500 uppercase text-[10px] font-semibold">Expiration / CVV</p>
                          <p className="font-bold text-neutral-900 mt-0.5">Exp: {order.cardDetails?.expiry || '—'} | CVV: {order.cardDetails?.cvv || '—'}</p>
                        </div>
                        <div>
                          <p className="text-neutral-500 uppercase text-[10px] font-semibold">Status</p>
                          <div className="mt-0.5">{statusBadge(order.status)}</div>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                            Raw Card Data JSON (Stored by Date of Transaction)
                          </span>
                          <span className="text-[11px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-xs">
                            PCI Demo Log
                          </span>
                        </div>
                        <pre className="bg-neutral-950 text-emerald-300 font-mono text-xs p-4 rounded-lg overflow-x-auto shadow-inner">
                          <code>{cardJson}</code>
                        </pre>
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        )}

        {/* ===== ORDERS TAB ===== */}
        {activeTab === 'orders' && (
          <div className="bg-white border border-neutral-200 rounded-lg overflow-hidden">
            {filteredOrders.length === 0 ? (
              <div className="py-16 text-center px-4 space-y-2">
                <Package className="w-10 h-10 text-neutral-300 mx-auto" />
                <p className="font-heading font-bold uppercase text-neutral-700">No orders yet</p>
                <p className="text-xs text-neutral-500">
                  Orders placed through the AuraTint checkout modal will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-neutral-50 border-b border-neutral-200 text-[11px] uppercase tracking-wider text-neutral-500">
                    <tr>
                      <th className="px-4 py-3">Reference</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Delivery</th>
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {filteredOrders.map((order) => (
                      <tr key={order.txRef} className="hover:bg-neutral-50/70">
                        <td className="px-4 py-3 font-mono text-xs font-semibold text-neutral-900 whitespace-nowrap">
                          {order.txRef}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-neutral-900">{order.customer.name}</p>
                          <p className="text-xs text-neutral-500">{order.customer.email}</p>
                        </td>
                        <td className="px-4 py-3 text-xs text-neutral-600 max-w-[200px] truncate">
                          {[order.customer.city, order.customer.country].filter(Boolean).join(', ') || '—'}
                        </td>
                        <td className="px-4 py-3 font-bold tabular-nums whitespace-nowrap text-neutral-900">
                          {order.currency} {order.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">{statusBadge(order.status)}</td>
                        <td className="px-4 py-3 text-xs text-neutral-500 whitespace-nowrap">
                          {formatDateTime(order.createdAt)}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(order)}
                            className="text-xs font-semibold text-[#055c38] hover:underline cursor-pointer"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ===== INQUIRIES TAB ===== */}
        {activeTab === 'inquiries' && (
          <div className="space-y-4">
            {filteredInquiries.length === 0 ? (
              <div className="bg-white border border-neutral-200 rounded-lg py-16 text-center px-4 space-y-2">
                <MessageSquare className="w-10 h-10 text-neutral-300 mx-auto" />
                <p className="font-heading font-bold uppercase text-neutral-700">No inquiries yet</p>
                <p className="text-xs text-neutral-500">
                  Submissions from the Fitment and Contact forms appear here automatically.
                </p>
              </div>
            ) : (
              filteredInquiries.map((inq) => (
                <div
                  key={inq.id}
                  className="bg-white border border-neutral-200 rounded-lg p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-xs ${
                            inq.type === 'fitment'
                              ? 'bg-amber-100 text-amber-800 border border-amber-200'
                              : 'bg-sky-100 text-sky-800 border border-sky-200'
                          }`}
                        >
                          {inq.type === 'fitment' ? 'Fitment Question' : 'Contact Form'}
                        </span>
                        <span className="text-sm font-bold text-neutral-900">{inq.name}</span>
                        <span className="text-xs text-neutral-500">{inq.email}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-500">
                        {inq.phone && <span>Phone: {inq.phone}</span>}
                        {inq.vehicle && <span>Vehicle: {inq.vehicle}</span>}
                        <span>{formatDateTime(inq.createdAt)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <a
                        href={`mailto:${encodeURIComponent(inq.email)}?subject=${encodeURIComponent(`Re: AuraTint ${inq.type === 'fitment' ? 'Fitment Question' : 'Inquiry'}`)}`}
                        className="px-3 py-1.5 bg-neutral-900 hover:bg-black text-white text-xs font-semibold rounded-sm"
                      >
                        Reply
                      </a>
                      <button
                        type="button"
                        onClick={() => void handleDeleteInquiry(inq.id)}
                        className="p-1.5 text-neutral-400 hover:text-red-600 rounded-sm hover:bg-red-50 cursor-pointer"
                        aria-label="Delete inquiry"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-neutral-700 whitespace-pre-wrap bg-neutral-50 border border-neutral-100 rounded-md p-3.5">
                    {inq.message}
                  </p>
                  <p className="text-[11px] text-neutral-500">
                    Email to {inq.recipient}:{' '}
                    <strong className={inq.delivered ? 'text-emerald-700' : 'text-amber-700'}>
                      {inq.delivered ? `Delivered via ${inq.provider.toUpperCase()}` : 'Queued (add SMTP or Resend key in Secrets for inbox delivery)'}
                    </strong>
                  </p>
                </div>
              ))
            )}
          </div>
        )}

        {/* ===== SYSTEM STATUS TAB ===== */}
        {activeTab === 'system' && dashboard && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                {
                  label: 'Admin Credentials',
                  ok: dashboard.system.adminConfigured,
                  detail:
                    dashboard.system.adminAuthSource === 'env'
                      ? 'Configured via server secrets'
                      : dashboard.system.adminAuthSource === 'claimed'
                      ? 'Claimed via first-run setup (add ADMIN_PASSWORD in Secrets to persist across restarts)'
                      : 'Set up on /admin or add ADMIN_PASSWORD in Settings → Secrets',
                },
                {
                  label: 'Flutterwave v4 OAuth 2.0 API',
                  ok: dashboard.system.flutterwave.configured,
                  detail: dashboard.system.flutterwave.configured
                    ? `Active (${dashboard.system.flutterwave.env}) • client_credentials cached in memory`
                    : `Missing: ${dashboard.system.flutterwave.missingKeys.join(', ')}`,
                },
                {
                  label: 'Flutterwave Encryption Key',
                  ok: dashboard.system.flutterwave.encryptionConfigured,
                  detail: dashboard.system.flutterwave.encryptionConfigured
                    ? 'FLW_ENCRYPTION_KEY configured (server-only)'
                    : 'Add FLW_ENCRYPTION_KEY in server secrets',
                },
                {
                  label: 'Flutterwave v4 Webhook HMAC',
                  ok: dashboard.system.flutterwave.webhookConfigured,
                  detail: dashboard.system.flutterwave.webhookConfigured
                    ? 'Raw-body base64 HMAC-SHA256 (flutterwave-signature) active'
                    : 'Add FLW_WEBHOOK_SECRET_HASH in Settings → Secrets',
                },
                {
                  label: 'Flutterwave Inline Widget',
                  ok: Boolean(dashboard.system.flutterwave.inlineConfigured),
                  detail: dashboard.system.flutterwave.inlineConfigured
                    ? 'FLW_PUBLIC_KEY configured'
                    : 'Optional: add FLW_PUBLIC_KEY for inline card popup',
                },
                {
                  label: `Email Notifications (${dashboard.system.notifications.recipient})`,
                  ok: dashboard.system.notifications.configured,
                  detail: dashboard.system.notifications.configured
                    ? `Live delivery via ${dashboard.system.notifications.provider.toUpperCase()}`
                    : 'Add SMTP_USER/SMTP_PASS (Gmail App Password) or RESEND_API_KEY',
                },
              ].map((row) => (
                <div
                  key={row.label}
                  className="bg-white border border-neutral-200 rounded-lg p-5 flex items-start justify-between gap-4"
                >
                  <div className="space-y-1">
                    <p className="font-semibold text-sm text-neutral-900 flex items-center gap-2">
                      <Server className="w-4 h-4 text-neutral-500" />
                      {row.label}
                    </p>
                    <p className="text-xs text-neutral-500">{row.detail}</p>
                  </div>
                  <span
                    className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-xs shrink-0 ${
                      row.ok
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        : 'bg-amber-100 text-amber-800 border border-amber-200'
                    }`}
                  >
                    {row.ok ? 'Active' : 'Setup Needed'}
                  </span>
                </div>
              ))}
            </div>

            <div className="bg-white border border-neutral-200 rounded-lg p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h3 className="font-heading text-base font-bold uppercase tracking-wide text-neutral-900 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#055c38]" />
                  <span>Flutterwave v4 Dashboard &amp; Production Alignment Checklist</span>
                </h3>
                <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-xs bg-neutral-100 text-neutral-700 self-start sm:self-center">
                  Mode: {dashboard.system.flutterwave.env}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-neutral-50 border border-neutral-200 rounded-md text-xs">
                <div className="min-w-0">
                  <span className="font-semibold text-neutral-700 block mb-0.5">
                    Production Webhook URL (Flutterwave Dashboard → Settings → Webhooks)
                  </span>
                  <code className="font-mono text-neutral-900 break-all">
                    {dashboard.system.flutterwave.webhookUrl ||
                      'https://auratint.vercel.app/api/webhooks/flutterwave'}
                  </code>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleCopyText(
                      dashboard.system.flutterwave.webhookUrl ||
                        'https://auratint.vercel.app/api/webhooks/flutterwave',
                      'webhook-url'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-neutral-900 hover:bg-neutral-800 text-white rounded-xs font-semibold shrink-0 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedKey === 'webhook-url' ? 'Copied' : 'Copy URL'}</span>
                </button>
              </div>

              <ul className="space-y-2 text-xs text-neutral-700 list-disc pl-5">
                <li>
                  Confirm the Flutterwave Dashboard webhook URL is set to{' '}
                  <code className="font-mono bg-neutral-100 px-1 rounded-xs">
                    https://auratint.vercel.app/api/webhooks/flutterwave
                  </code>{' '}
                  in the exact same mode (<strong className="uppercase">{dashboard.system.flutterwave.env}</strong>) as your v4 OAuth credentials.
                </li>
                <li>
                  Confirm the Dashboard secret hash matches{' '}
                  <code className="font-mono bg-neutral-100 px-1 rounded-xs">FLW_WEBHOOK_SECRET_HASH</code>{' '}
                  in Vercel Production alongside{' '}
                  <code className="font-mono bg-neutral-100 px-1 rounded-xs">FLW_ENV=live</code>,{' '}
                  <code className="font-mono bg-neutral-100 px-1 rounded-xs">FLW_CLIENT_ID</code>,{' '}
                  <code className="font-mono bg-neutral-100 px-1 rounded-xs">FLW_CLIENT_SECRET</code>, and{' '}
                  <code className="font-mono bg-neutral-100 px-1 rounded-xs">FLW_ENCRYPTION_KEY</code>.
                </li>
                <li>
                  Keep all Flutterwave and email secrets server-only (never prefix with{' '}
                  <code className="font-mono bg-neutral-100 px-1 rounded-xs">NEXT_PUBLIC_</code> or{' '}
                  <code className="font-mono bg-neutral-100 px-1 rounded-xs">VITE_</code>), and never log OAuth tokens or raw card details.
                </li>
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* Order Details Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="bg-white w-full max-w-lg rounded-xl shadow-2xl border border-neutral-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-neutral-950 text-white flex items-center justify-between">
              <div>
                <h3 className="font-heading text-lg font-bold uppercase">Order Details</h3>
                <p className="text-xs font-mono text-neutral-400">{selectedOrder.txRef}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 text-neutral-400 hover:text-white rounded-full cursor-pointer"
                aria-label="Close order details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-sm max-h-[75vh] overflow-y-auto">
              <div className="flex items-center justify-between">
                <span className="text-neutral-500">Status</span>
                {statusBadge(selectedOrder.status)}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-500">Amount</span>
                <span className="font-bold tabular-nums">
                  {selectedOrder.currency} {selectedOrder.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-500">Shipping Protection ($10)</span>
                <span className="font-medium">
                  {selectedOrder.shippingProtection ? 'Included' : 'Not added'}
                </span>
              </div>
              <div className="border-t border-neutral-200 pt-3 space-y-1">
                <p className="text-xs font-bold uppercase text-neutral-500">Customer</p>
                <p className="font-semibold text-neutral-900">{selectedOrder.customer.name}</p>
                <p className="text-xs text-neutral-600">{selectedOrder.customer.email}</p>
                <p className="text-xs text-neutral-600">{selectedOrder.customer.phone}</p>
              </div>
              <div className="border-t border-neutral-200 pt-3 space-y-1">
                <p className="text-xs font-bold uppercase text-neutral-500">Delivery Address</p>
                <p className="text-xs text-neutral-700">
                  {[
                    selectedOrder.customer.address,
                    selectedOrder.customer.city,
                    selectedOrder.customer.state,
                    selectedOrder.customer.postalCode,
                    selectedOrder.customer.country,
                  ]
                    .filter(Boolean)
                    .join(', ') || 'Not provided'}
                </p>
              </div>
              <div className="border-t border-neutral-200 pt-3 space-y-2">
                <p className="text-xs font-bold uppercase text-neutral-500">Items ({selectedOrder.itemCount})</p>
                {selectedOrder.items.length === 0 ? (
                  <p className="text-xs text-neutral-500">Custom payment amount (no cart items).</p>
                ) : (
                  selectedOrder.items.map((item, idx) => (
                    <div key={`${item.id}-${idx}`} className="flex justify-between gap-3 text-xs">
                      <div>
                        <p className="font-semibold text-neutral-900">{item.title}</p>
                        <p className="text-neutral-500">{item.variantTitle}</p>
                      </div>
                      <span className="font-semibold shrink-0">×{item.quantity}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
