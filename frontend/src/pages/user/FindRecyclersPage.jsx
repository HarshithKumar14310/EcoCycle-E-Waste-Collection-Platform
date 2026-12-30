import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Mail,
  MapPin,
  Navigation,
  Phone,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import RecyclerMap from '../../components/RecyclerMap';
import EmptyState from '../../components/EmptyState';
import { CardGridSkeleton } from '../../components/Skeleton';

export default function FindRecyclersPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [recyclers, setRecyclers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [myUnassignedRequests, setMyUnassignedRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedRecycler, setSelectedRecycler] = useState(null);
  const [selectedRequestId, setSelectedRequestId] = useState('');
  const [assigning, setAssigning] = useState(false);

  const [filters, setFilters] = useState({
    city: user?.city || '',
    pincode: '',
    categoryId: '',
    search: '',
  });

  const fetchRecyclers = async (overrideFilters = filters) => {
    setLoading(true);
    try {
      const { data } = await api.get('/recyclers', {
        params: {
          city: overrideFilters.city,
          pincode: overrideFilters.pincode,
          categoryIds: overrideFilters.categoryId,
          search: overrideFilters.search,
        },
      });
      setRecyclers(data.recyclers || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to search recyclers.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api.get('/categories').then(({ data }) => setCategories(data.categories || [])).catch(() => {});
    api
      .get('/requests/my', { params: { status: 'SUBMITTED', limit: 20 } })
      .then(({ data }) => {
        const list = data.requests || [];
        setMyUnassignedRequests(list);
        if (list.length > 0) setSelectedRequestId(String(list[0].id));
      })
      .catch(() => {});
    fetchRecyclers();
  }, []);

  const handleCategoryChip = (catId) => {
    const next = { ...filters, categoryId: filters.categoryId === String(catId) ? '' : String(catId) };
    setFilters(next);
    fetchRecyclers(next);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchRecyclers();
  };

  const handleAssignToRequest = async () => {
    if (!selectedRecycler || !selectedRequestId) return;
    setAssigning(true);
    try {
      await api.patch(`/requests/${selectedRequestId}/assign-recycler`, {
        recycler_id: selectedRecycler.id,
        remarks: `Assigned ${selectedRecycler.organization_name} from Recycler Discovery.`,
      });
      toast.success(`Assigned ${selectedRecycler.organization_name} to your request.`);
      setMyUnassignedRequests((prev) =>
        prev.filter((r) => String(r.id) !== String(selectedRequestId))
      );
      setSelectedRecycler(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setAssigning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Recycler Discovery</h2>
        <p className="text-sm text-slate-500">
          Explore administrator-approved recycling facilities with interactive map zoom, category filters, and live location matching.
        </p>
      </div>

      {/* Filter Bar + Interactive Category Chips */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <form onSubmit={handleSearch} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="text"
            value={filters.search}
            onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
            placeholder="Organization or locality..."
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-forest-700 focus:outline-none"
          />
          <input
            type="text"
            value={filters.city}
            onChange={(e) => setFilters((p) => ({ ...p, city: e.target.value }))}
            placeholder="City (e.g., Bengaluru)"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-forest-700 focus:outline-none"
          />
          <input
            type="text"
            value={filters.pincode}
            onChange={(e) => setFilters((p) => ({ ...p, pincode: e.target.value }))}
            placeholder="Pincode (e.g., 560001)"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-forest-700 focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest-700 px-4 py-2 text-sm font-semibold text-white hover:bg-forest-800"
          >
            <Search className="h-4 w-4" />
            Match Recyclers
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs font-semibold text-slate-500">Filter by stream:</span>
          <button
            type="button"
            onClick={() => handleCategoryChip('')}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
              filters.categoryId === ''
                ? 'bg-forest-700 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All Streams
          </button>
          {categories.map((c) => {
            const active = filters.categoryId === String(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => handleCategoryChip(c.id)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-forest-700 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {c.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Map */}
      <RecyclerMap
        recyclers={recyclers}
        selectedRecyclerId={selectedRecycler?.id}
        onSelectRecycler={(rec) => setSelectedRecycler(rec)}
      />

      {/* Staggered Result Cards */}
      {loading ? (
        <CardGridSkeleton count={3} />
      ) : recyclers.length === 0 ? (
        <EmptyState
          title="No approved recyclers matched your filter"
          description="Try clearing the city, pincode, or category filter to see all verified partners."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {recyclers.map((rec, idx) => {
            const isSelected = selectedRecycler?.id === rec.id;
            return (
              <motion.div
                key={rec.id}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: idx * 0.06 }}
                onClick={() => setSelectedRecycler(rec)}
                className={`cursor-pointer rounded-2xl border p-5 shadow-sm transition-all ${
                  isSelected
                    ? 'border-forest-700 bg-emerald-50/40 ring-2 ring-emerald-500/30'
                    : 'border-slate-200 bg-white hover:border-emerald-300'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900">
                        {rec.organization_name}
                      </h3>
                      <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                    </div>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-forest-700" />
                      {rec.service_address}, {rec.city} - {rec.pincode} ({rec.service_radius_km} km)
                    </p>
                  </div>
                  {rec.match_score > 0 && (
                    <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-forest-800">
                      {rec.match_score}% match
                    </span>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {rec.accepted_categories?.map((cat) => (
                    <span
                      key={cat.id}
                      className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                    >
                      {cat.name}
                    </span>
                  ))}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                  <span className="flex items-center gap-1.5 text-slate-600">
                    <Phone className="h-3.5 w-3.5 text-forest-700" />
                    {rec.contact_phone || rec.contact_email}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-forest-700">
                    <Navigation className="h-3.5 w-3.5" />
                    Inspect &amp; Zoom
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Sliding Recycler Details Drawer */}
      <AnimatePresence>
        {selectedRecycler && (
          <motion.div
            key="recycler-drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setSelectedRecycler(null)}
          >
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-full max-w-md flex-col justify-between overflow-y-auto bg-white p-6 shadow-2xl"
            >
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-forest-700">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      APPROVED PARTNER
                    </span>
                    <h3 className="mt-2 text-xl font-bold text-slate-900">
                      {selectedRecycler.organization_name}
                    </h3>
                    {selectedRecycler.license_number && (
                      <p className="text-xs text-slate-500">
                        License: {selectedRecycler.license_number}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedRecycler(null)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                    aria-label="Close details drawer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {selectedRecycler.description && (
                  <p className="text-sm leading-relaxed text-slate-600">
                    {selectedRecycler.description}
                  </p>
                )}

                <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" />
                    <div>
                      <p className="font-semibold text-slate-900">Facility Address</p>
                      <p className="text-slate-600">
                        {selectedRecycler.service_address}, {selectedRecycler.city} -{' '}
                        {selectedRecycler.pincode}
                      </p>
                      {selectedRecycler.service_area && (
                        <p className="mt-1 text-slate-500">
                          Service Area: {selectedRecycler.service_area} ({selectedRecycler.service_radius_km} km)
                        </p>
                      )}
                    </div>
                  </div>

                  {selectedRecycler.contact_phone && (
                    <div className="flex items-center gap-2.5">
                      <Phone className="h-4 w-4 shrink-0 text-forest-700" />
                      <span className="text-slate-700">{selectedRecycler.contact_phone}</span>
                    </div>
                  )}

                  {selectedRecycler.contact_email && (
                    <div className="flex items-center gap-2.5">
                      <Mail className="h-4 w-4 shrink-0 text-forest-700" />
                      <span className="text-slate-700">{selectedRecycler.contact_email}</span>
                    </div>
                  )}
                </div>

                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Accepted E-Waste Categories
                  </h4>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {selectedRecycler.accepted_categories?.map((cat) => (
                      <span
                        key={cat.id}
                        className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-1 text-xs font-semibold text-forest-800"
                      >
                        {cat.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-6 border-t border-slate-200 pt-4">
                {myUnassignedRequests.length > 0 ? (
                  <div className="space-y-3">
                    <label className="block text-xs font-semibold text-slate-700">
                      Assign to one of your submitted requests:
                    </label>
                    <select
                      value={selectedRequestId}
                      onChange={(e) => setSelectedRequestId(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    >
                      {myUnassignedRequests.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.request_code} — {r.city} ({r.total_estimated_weight_kg} kg)
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={assigning}
                      onClick={handleAssignToRequest}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-forest-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest-800 disabled:opacity-60"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {assigning ? 'Assigning...' : 'Assign This Recycler'}
                    </button>
                  </div>
                ) : (
                  <p className="text-center text-xs text-slate-500">
                    You have no unassigned SUBMITTED requests to assign right now.
                  </p>
                )}
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
