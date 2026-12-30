import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Building2, Leaf, User } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getDashboardPathByRole } from '../../components/ProtectedRoute';

const INPUT_CLASS =
  'mt-1.5 w-full rounded-xl border border-[#F1F5EB]/20 bg-[#07130E]/90 px-3.5 py-2.5 text-sm font-medium text-[#F1F5EB] placeholder:text-[#F1F5EB]/40 focus:border-[#B6F36B] focus:outline-none focus:ring-2 focus:ring-[#B6F36B]/25';

const LABEL_CLASS = 'block text-xs font-bold uppercase tracking-wider text-[#B6F36B]';

export default function RegisterPage() {
  const [role, setRole] = useState('USER');
  const [categories, setCategories] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextUrl = searchParams.get('next');

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    address: '',
    city: '',
    pincode: '',
    organization_name: '',
    license_number: '',
    service_address: '',
    service_area: '',
    service_radius_km: 25,
    description: '',
    category_ids: [],
  });

  useEffect(() => {
    api
      .get('/categories')
      .then(({ data }) => {
        setCategories(data.categories || []);
      })
      .catch(() => {});
  }, []);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const toggleCategory = (catId) => {
    setForm((prev) => {
      const exists = prev.category_ids.includes(catId);
      return {
        ...prev,
        category_ids: exists
          ? prev.category_ids.filter((id) => id !== catId)
          : [...prev.category_ids, catId],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (role === 'RECYCLER' && form.category_ids.length === 0) {
      setError('Please select at least one accepted e-waste category.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        pincode: form.pincode.trim(),
        role,
      };

      if (role === 'RECYCLER') {
        payload.organization_name = form.organization_name.trim();
        payload.license_number = form.license_number.trim();
        payload.service_address = (form.service_address || form.address).trim();
        payload.service_area = form.service_area.trim() || form.city.trim();
        payload.service_radius_km = Number(form.service_radius_km) || 25;
        payload.description = form.description.trim();
        payload.category_ids = form.category_ids;
      }

      const data = await register(payload);
      toast.success(data.message);
      if (nextUrl && data.user.role === 'USER') {
        navigate(nextUrl);
      } else {
        navigate(getDashboardPathByRole(data.user.role));
      }
    } catch (err) {
      const msg = getErrorMessage(err, 'Registration failed.');
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#07130E] px-4 py-10 text-[#F1F5EB] sm:px-6 lg:px-8">
      <div className="bg-grain pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute -left-24 top-20 h-96 w-96 rounded-full bg-[#16A34A]/20 blur-[140px]" />
      <div className="pointer-events-none absolute -right-24 bottom-10 h-96 w-96 rounded-full bg-[#B6F36B]/12 blur-[140px]" />

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="relative z-10 mx-auto max-w-2xl"
      >
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#B6F36B] hover:text-[#F1F5EB] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to EcoCycle Home
        </Link>

        <div className="rounded-3xl border border-[#B6F36B]/25 bg-[#10291D]/90 p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#B6F36B] text-[#07130E] shadow-[0_0_20px_rgba(182,243,107,0.3)]">
              <Leaf className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-[#F1F5EB]">
                Create Your <span className="text-[#B6F36B]">EcoCycle</span> Account
              </h1>
              <p className="text-xs font-medium text-[#F1F5EB]/75">
                Join as a Citizen/Business or register as an Authorized Recycling Partner
              </p>
            </div>
          </div>

          {/* Highlighted Role Toggle */}
          <div className="mt-6 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setRole('USER')}
              className={`flex items-center justify-center gap-2 rounded-2xl border p-3.5 text-sm font-bold transition-all ${
                role === 'USER'
                  ? 'border-[#B6F36B] bg-[#B6F36B] text-[#07130E] shadow-[0_0_20px_rgba(182,243,107,0.22)]'
                  : 'border-[#F1F5EB]/20 bg-[#07130E]/70 text-[#F1F5EB]/80 hover:border-[#B6F36B]/50 hover:text-[#F1F5EB]'
              }`}
            >
              <User className="h-4 w-4" />
              Citizen / Household
            </button>
            <button
              type="button"
              onClick={() => setRole('RECYCLER')}
              className={`flex items-center justify-center gap-2 rounded-2xl border p-3.5 text-sm font-bold transition-all ${
                role === 'RECYCLER'
                  ? 'border-[#B6F36B] bg-[#B6F36B] text-[#07130E] shadow-[0_0_20px_rgba(182,243,107,0.22)]'
                  : 'border-[#F1F5EB]/20 bg-[#07130E]/70 text-[#F1F5EB]/80 hover:border-[#B6F36B]/50 hover:text-[#F1F5EB]'
              }`}
            >
              <Building2 className="h-4 w-4" />
              Recycling Partner
            </button>
          </div>

          {role === 'RECYCLER' && (
            <div className="mt-4 rounded-xl border border-amber-400/40 bg-amber-950/60 px-4 py-3 text-xs font-medium text-amber-200">
              Note: Recycler accounts remain <strong className="text-[#B6F36B]">PENDING</strong>{' '}
              until verified and approved by an EcoCycle administrator.
            </div>
          )}

          {error && (
            <div className="mt-4 rounded-xl border border-red-400/40 bg-red-950/70 px-3.5 py-2.5 text-sm font-medium text-red-200">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>
                  {role === 'RECYCLER' ? 'Contact Person Name *' : 'Full Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={form.full_name}
                  onChange={(e) => updateField('full_name', e.target.value)}
                  placeholder="Aarav Sharma"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Email Address *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  placeholder="you@example.com"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>Password (min 8 chars) *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => updateField('password', e.target.value)}
                  placeholder="••••••••"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Confirm Password *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.confirmPassword}
                  onChange={(e) => updateField('confirmPassword', e.target.value)}
                  placeholder="••••••••"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className={LABEL_CLASS}>Phone</label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  placeholder="+91-..."
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>City {role === 'RECYCLER' ? '*' : ''}</label>
                <input
                  type="text"
                  required={role === 'RECYCLER'}
                  value={form.city}
                  onChange={(e) => updateField('city', e.target.value)}
                  placeholder="Bengaluru"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Pincode {role === 'RECYCLER' ? '*' : ''}</label>
                <input
                  type="text"
                  required={role === 'RECYCLER'}
                  value={form.pincode}
                  onChange={(e) => updateField('pincode', e.target.value)}
                  placeholder="560001"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            {role === 'USER' && (
              <div>
                <label className={LABEL_CLASS}>Street Address</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => updateField('address', e.target.value)}
                  placeholder="Street, apartment, landmark"
                  className={INPUT_CLASS}
                />
              </div>
            )}

            {role === 'RECYCLER' && (
              <div className="space-y-4 border-t border-[#F1F5EB]/15 pt-4">
                <h3 className="font-display text-sm font-bold text-[#B6F36B]">
                  Organization &amp; Service Details
                </h3>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className={LABEL_CLASS}>Organization Name *</label>
                    <input
                      type="text"
                      required
                      value={form.organization_name}
                      onChange={(e) => updateField('organization_name', e.target.value)}
                      placeholder="GreenLoop Recyclers Pvt. Ltd."
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Authorization / License Number</label>
                    <input
                      type="text"
                      value={form.license_number}
                      onChange={(e) => updateField('license_number', e.target.value)}
                      placeholder="CPCB / SPCB Permit ID"
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className={LABEL_CLASS}>Facility / Service Address *</label>
                    <input
                      type="text"
                      required
                      value={form.service_address}
                      onChange={(e) => updateField('service_address', e.target.value)}
                      placeholder="Plot 14, Industrial Area"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Service Radius (km) *</label>
                    <input
                      type="number"
                      min={1}
                      max={500}
                      required
                      value={form.service_radius_km}
                      onChange={(e) => updateField('service_radius_km', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div>
                  <label className={LABEL_CLASS}>Service Areas / Localities</label>
                  <input
                    type="text"
                    value={form.service_area}
                    onChange={(e) => updateField('service_area', e.target.value)}
                    placeholder="Indiranagar, Koramangala, Whitefield"
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className={`${LABEL_CLASS} mb-2`}>Accepted E-Waste Categories *</label>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {categories.map((cat) => {
                      const checked = form.category_ids.includes(cat.id);
                      return (
                        <label
                          key={cat.id}
                          className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                            checked
                              ? 'border-[#B6F36B] bg-[#B6F36B]/15 text-[#B6F36B]'
                              : 'border-[#F1F5EB]/15 bg-[#07130E]/70 text-[#F1F5EB]/80 hover:border-[#B6F36B]/40'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleCategory(cat.id)}
                            className="h-4 w-4 rounded accent-[#B6F36B]"
                          />
                          <span>{cat.name}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-[#B6F36B] px-4 py-3 text-sm font-bold text-[#07130E] shadow-[0_0_24px_rgba(182,243,107,0.28)] hover:bg-[#a6ea52] disabled:opacity-60 transition-all"
            >
              {submitting
                ? 'Creating Account...'
                : role === 'RECYCLER'
                ? 'Submit Recycler Application'
                : 'Create User Account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#F1F5EB]/80">
            Already registered?{' '}
            <Link
              to={nextUrl ? `/login?next=${encodeURIComponent(nextUrl)}` : '/login'}
              className="font-bold text-[#B6F36B] underline decoration-[#B6F36B]/50 underline-offset-4 hover:text-[#F1F5EB]"
            >
              Sign in here
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
