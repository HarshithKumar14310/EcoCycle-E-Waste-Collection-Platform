import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';

export default function RecyclerProfilePage() {
  const { recyclerProfile, setRecyclerProfile } = useAuth();
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    organization_name: recyclerProfile?.organization_name || '',
    license_number: recyclerProfile?.license_number || '',
    contact_person: recyclerProfile?.contact_person || '',
    contact_phone: recyclerProfile?.contact_phone || '',
    service_address: recyclerProfile?.service_address || '',
    city: recyclerProfile?.city || '',
    pincode: recyclerProfile?.pincode || '',
    service_area: recyclerProfile?.service_area || '',
    service_radius_km: recyclerProfile?.service_radius_km || 25,
    latitude: recyclerProfile?.latitude ?? '',
    longitude: recyclerProfile?.longitude ?? '',
    description: recyclerProfile?.description || '',
    category_ids: (recyclerProfile?.accepted_categories || []).map((c) => c.id),
  });

  useEffect(() => {
    api.get('/categories').then(({ data }) => setCategories(data.categories || [])).catch(() => {});
    api.get('/auth/me').then(({ data }) => {
      if (data.recyclerProfile) {
        const rp = data.recyclerProfile;
        setRecyclerProfile(rp);
        setForm({
          organization_name: rp.organization_name || '',
          license_number: rp.license_number || '',
          contact_person: rp.contact_person || '',
          contact_phone: rp.contact_phone || '',
          service_address: rp.service_address || '',
          city: rp.city || '',
          pincode: rp.pincode || '',
          service_area: rp.service_area || '',
          service_radius_km: rp.service_radius_km || 25,
          latitude: rp.latitude ?? '',
          longitude: rp.longitude ?? '',
          description: rp.description || '',
          category_ids: (rp.accepted_categories || []).map((c) => c.id),
        });
      }
    }).catch(() => {});
  }, []);

  const toggleCategory = (catId) => {
    setForm((prev) => ({
      ...prev,
      category_ids: prev.category_ids.includes(catId)
        ? prev.category_ids.filter((id) => id !== catId)
        : [...prev.category_ids, catId],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.category_ids.length === 0) {
      toast.warning('Select at least one accepted e-waste category.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        service_radius_km: Number(form.service_radius_km),
        latitude: form.latitude === '' ? null : Number(form.latitude),
        longitude: form.longitude === '' ? null : Number(form.longitude),
      };
      const { data } = await api.put('/recycler/profile', payload);
      setRecyclerProfile(data.recyclerProfile);
      toast.success(data.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Organization Profile</h2>
          <p className="text-sm text-slate-500">
            Keep your facility address, service radius, and accepted e-waste categories accurate.
          </p>
        </div>
        <StatusBadge status={recyclerProfile?.approval_status || 'PENDING'} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Organization Name *</label>
            <input
              type="text"
              required
              value={form.organization_name}
              onChange={(e) => setForm((p) => ({ ...p, organization_name: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">License Number</label>
            <input
              type="text"
              value={form.license_number}
              onChange={(e) => setForm((p) => ({ ...p, license_number: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Contact Person</label>
            <input
              type="text"
              value={form.contact_person}
              onChange={(e) => setForm((p) => ({ ...p, contact_person: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Contact Phone</label>
            <input
              type="text"
              value={form.contact_phone}
              onChange={(e) => setForm((p) => ({ ...p, contact_phone: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700">Facility Address *</label>
            <input
              type="text"
              required
              value={form.service_address}
              onChange={(e) => setForm((p) => ({ ...p, service_address: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Service Radius (km) *</label>
            <input
              type="number"
              min={1}
              max={500}
              required
              value={form.service_radius_km}
              onChange={(e) => setForm((p) => ({ ...p, service_radius_km: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">City *</label>
            <input
              type="text"
              required
              value={form.city}
              onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Pincode *</label>
            <input
              type="text"
              required
              value={form.pincode}
              onChange={(e) => setForm((p) => ({ ...p, pincode: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Service Areas</label>
            <input
              type="text"
              value={form.service_area}
              onChange={(e) => setForm((p) => ({ ...p, service_area: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Latitude (Map Pin)</label>
            <input
              type="number"
              step="0.000001"
              value={form.latitude}
              onChange={(e) => setForm((p) => ({ ...p, latitude: e.target.value }))}
              placeholder="12.9716"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Longitude (Map Pin)</label>
            <input
              type="number"
              step="0.000001"
              value={form.longitude}
              onChange={(e) => setForm((p) => ({ ...p, longitude: e.target.value }))}
              placeholder="77.5946"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">Description</label>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-2">
            Accepted E-Waste Categories *
          </label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {categories.map((cat) => {
              const checked = form.category_ids.includes(cat.id);
              return (
                <label
                  key={cat.id}
                  className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
                    checked
                      ? 'border-forest-700 bg-emerald-50 text-forest-800'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleCategory(cat.id)}
                  />
                  <span>{cat.name}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-forest-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-forest-800 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Update Organization Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
