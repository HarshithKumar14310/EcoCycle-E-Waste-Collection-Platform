import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Building2, Leaf, Lock, Mail, ShieldCheck, Sparkles, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../services/api';
import { getDashboardPathByRole } from '../../components/ProtectedRoute';

const PORTAL_CONFIG = {
  USER: {
    title: 'Citizen / User Login',
    subtitle: 'Schedule e-waste pickups, track requests, and earn Green Points',
    icon: User,
    badge: 'USER PORTAL',
  },
  RECYCLER: {
    title: 'Recycler Partner Login',
    subtitle: 'Manage assigned pickups, schedules, and verified recycling logs',
    icon: Building2,
    badge: 'RECYCLER PORTAL',
  },
  ADMIN: {
    title: 'Administrator Login',
    subtitle: 'Oversee users, recycler approvals, assignments, and analytics',
    icon: ShieldCheck,
    badge: 'ADMIN PORTAL',
  },
};

export default function LoginPage({ portalRole = null }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const { login, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextUrl = searchParams.get('next');

  const config = portalRole ? PORTAL_CONFIG[portalRole] : null;
  const PortalIcon = config?.icon || Leaf;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await login(email.trim(), password);

      if (portalRole && data.user.role !== portalRole) {
        logout();
        const actualPortal = `/login/${data.user.role.toLowerCase()}`;
        const msg = `This login link is for ${portalRole} accounts only. Please sign in at ${actualPortal}.`;
        setError(msg);
        toast.error(msg);
        return;
      }

      toast.success(`Welcome back, ${data.user.full_name}!`);
      if (nextUrl && data.user.role === 'USER') {
        navigate(nextUrl);
      } else {
        navigate(getDashboardPathByRole(data.user.role));
      }
    } catch (err) {
      const msg = getErrorMessage(err, 'Invalid email or password.');
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoAccount = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('Demo@1234');
    setError('');
  };

  return (
    <div className="relative flex min-h-screen flex-col justify-center overflow-hidden bg-[#07130E] px-4 py-10 text-[#F1F5EB] sm:px-6 lg:px-8">
      <div className="bg-grain pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute -left-24 top-1/4 h-96 w-96 rounded-full bg-[#16A34A]/20 blur-[140px]" />
      <div className="pointer-events-none absolute -right-24 bottom-1/4 h-96 w-96 rounded-full bg-[#B6F36B]/12 blur-[140px]" />

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="relative z-10 mx-auto w-full max-w-md"
      >
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#B6F36B] hover:text-[#F1F5EB] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to EcoCycle Home
        </Link>

        {/* Separate Portal Switcher Links */}
        <div className="mb-4 grid grid-cols-3 gap-2 rounded-2xl border border-[#F1F5EB]/15 bg-[#10291D]/70 p-1.5">
          {[
            { role: 'USER', label: 'User', to: '/login/user' },
            { role: 'RECYCLER', label: 'Recycler', to: '/login/recycler' },
            { role: 'ADMIN', label: 'Admin', to: '/login/admin' },
          ].map((tab) => {
            const active = portalRole === tab.role;
            return (
              <Link
                key={tab.role}
                to={tab.to}
                className={`rounded-xl py-2 text-center text-xs font-bold transition-all ${
                  active
                    ? 'bg-[#B6F36B] text-[#07130E] shadow-xs'
                    : 'text-[#F1F5EB]/75 hover:bg-[#07130E]/60 hover:text-[#B6F36B]'
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>

        <div className="rounded-3xl border border-[#B6F36B]/25 bg-[#10291D]/90 p-8 shadow-2xl backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#B6F36B] text-[#07130E] shadow-[0_0_20px_rgba(182,243,107,0.3)]">
              <PortalIcon className="h-5 w-5" />
            </div>
            <div>
              {config && (
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#B6F36B]">
                  {config.badge}
                </span>
              )}
              <h1 className="font-display text-2xl font-bold text-[#F1F5EB]">
                {config ? config.title : 'Sign in to EcoCycle'}
              </h1>
              <p className="text-xs font-medium text-[#F1F5EB]/75">
                {config ? config.subtitle : 'Select a portal above or sign in directly'}
              </p>
            </div>
          </div>

          {error && (
            <div className="mt-5 rounded-xl border border-red-400/40 bg-red-950/70 px-3.5 py-2.5 text-sm font-medium text-red-200">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-bold uppercase tracking-wider text-[#B6F36B]"
              >
                Email Address
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#B6F36B]/80" />
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-[#F1F5EB]/20 bg-[#07130E]/90 py-2.5 pl-10 pr-3.5 text-sm font-medium text-[#F1F5EB] placeholder:text-[#F1F5EB]/40 focus:border-[#B6F36B] focus:outline-none focus:ring-2 focus:ring-[#B6F36B]/25"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-bold uppercase tracking-wider text-[#B6F36B]"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#B6F36B]/80" />
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-[#F1F5EB]/20 bg-[#07130E]/90 py-2.5 pl-10 pr-3.5 text-sm font-medium text-[#F1F5EB] placeholder:text-[#F1F5EB]/40 focus:border-[#B6F36B] focus:outline-none focus:ring-2 focus:ring-[#B6F36B]/25"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-[#B6F36B] px-4 py-3 text-sm font-bold text-[#07130E] shadow-[0_0_24px_rgba(182,243,107,0.28)] hover:bg-[#a6ea52] disabled:opacity-60 transition-all"
            >
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          {/* Portal-specific Demo Quick-Fill */}
          <div className="mt-6 rounded-2xl border border-[#B6F36B]/25 bg-[#07130E]/80 p-4">
            {portalRole === 'ADMIN' ? (
              <p className="text-[11px] leading-relaxed text-[#F1F5EB]/75">
                Admin accounts are provisioned separately in development via{' '}
                <code className="rounded bg-[#10291D] px-1.5 py-0.5 text-[#B6F36B]">
                  npm run db:seed-admin
                </code>
                .
              </p>
            ) : (
              <>
                <p className="flex items-center gap-1.5 text-xs font-bold text-[#B6F36B]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Demo Accounts (Password: <span className="text-[#F1F5EB]">Demo@1234</span>)
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(!portalRole || portalRole === 'USER') && (
                    <button
                      type="button"
                      onClick={() => fillDemoAccount('aarav@ecocycle.demo')}
                      className="rounded-full border border-[#B6F36B]/40 bg-[#10291D] px-3 py-1 text-xs font-semibold text-[#F1F5EB] hover:bg-[#B6F36B] hover:text-[#07130E] transition-colors"
                    >
                      Demo User
                    </button>
                  )}
                  {(!portalRole || portalRole === 'RECYCLER') && (
                    <>
                      <button
                        type="button"
                        onClick={() => fillDemoAccount('greenloop@ecocycle.demo')}
                        className="rounded-full border border-[#16A34A]/60 bg-[#10291D] px-3 py-1 text-xs font-semibold text-[#B6F36B] hover:bg-[#B6F36B] hover:text-[#07130E] transition-colors"
                      >
                        Approved Recycler
                      </button>
                      <button
                        type="button"
                        onClick={() => fillDemoAccount('pending.recycler@ecocycle.demo')}
                        className="rounded-full border border-amber-400/50 bg-[#10291D] px-3 py-1 text-xs font-semibold text-amber-300 hover:bg-amber-400 hover:text-[#07130E] transition-colors"
                      >
                        Pending Recycler
                      </button>
                    </>
                  )}
                </div>
              </>
            )}
          </div>

          {portalRole !== 'ADMIN' && (
            <p className="mt-6 text-center text-sm text-[#F1F5EB]/80">
              Don&apos;t have an account?{' '}
              <Link
                to={nextUrl ? `/register?next=${encodeURIComponent(nextUrl)}` : '/register'}
                className="font-bold text-[#B6F36B] underline decoration-[#B6F36B]/50 underline-offset-4 hover:text-[#F1F5EB]"
              >
                Create one
              </Link>
            </p>
          )}
        </div>
      </motion.div>
    </div>
  );
}
