import React, { useEffect, useState } from 'react';
import { Check, MapPin, Search, X } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import { CardGridSkeleton } from '../../components/Skeleton';
import EmptyState from '../../components/EmptyState';

export default function RecyclerManagementPage() {
  const [recyclers, setRecyclers] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [reviewModal, setReviewModal] = useState(null); // { recycler, decision }
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const toast = useToast();

  const fetchRecyclers = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/recyclers', {
        params: { status: statusFilter, search },
      });
      setRecyclers(data.recyclers || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecyclers();
  }, [statusFilter]);

  const handleDecisionSubmit = async (e) => {
    e.preventDefault();
    if (!reviewModal) return;
    setSubmitting(true);
    try {
      const { data } = await api.patch(`/admin/recyclers/${reviewModal.recycler.id}/approval`, {
        approval_status: reviewModal.decision,
        approval_remarks: remarks,
      });
      toast.success(data.message);
      setReviewModal(null);
      setRemarks('');
      fetchRecyclers();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Recycler Management</h2>
        <p className="text-sm text-slate-500">
          Review pending applications, inspect service areas &amp; accepted categories, and approve partners.
        </p>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchRecyclers();
          }}
          className="flex flex-1 gap-2"
        >
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Organization, city, pincode..."
              className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Search
          </button>
        </form>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium"
        >
          <option value="ALL">All Applications</option>
          <option value="PENDING">PENDING</option>
          <option value="APPROVED">APPROVED</option>
          <option value="REJECTED">REJECTED</option>
        </select>
      </div>

      {loading ? (
        <CardGridSkeleton count={4} />
      ) : recyclers.length === 0 ? (
        <EmptyState
          title="No recyclers found"
          description="Try changing the status filter or search criteria."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {recyclers.map((rec) => (
            <div
              key={rec.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{rec.organization_name}</h3>
                    <p className="text-xs text-slate-500">
                      Contact: {rec.owner_name} ({rec.owner_email}) • License:{' '}
                      {rec.license_number || 'Not provided'}
                    </p>
                  </div>
                  <StatusBadge status={rec.approval_status} />
                </div>

                <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-700">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-forest-700" />
                  {rec.service_address}, {rec.city} - {rec.pincode} ({rec.service_radius_km} km radius)
                </p>
                {rec.service_area && (
                  <p className="mt-1 text-xs text-slate-500">
                    <strong>Service Areas:</strong> {rec.service_area}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {rec.accepted_categories?.map((c) => (
                    <span
                      key={c.id}
                      className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                    >
                      {c.name}
                    </span>
                  ))}
                </div>

                {rec.approval_remarks && (
                  <p className="mt-3 rounded-lg bg-slate-50 p-2 text-xs text-slate-600">
                    <strong>Remarks:</strong> {rec.approval_remarks}
                  </p>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs">
                <span className="text-slate-500">
                  Requests: <strong>{rec.total_assigned_requests}</strong> • Collected:{' '}
                  <strong>{rec.total_collected_kg} kg</strong>
                </span>
                <div className="flex gap-2">
                  {rec.approval_status !== 'APPROVED' && (
                    <button
                      type="button"
                      onClick={() => {
                        setRemarks('Verified credentials and service coverage.');
                        setReviewModal({ recycler: rec, decision: 'APPROVED' });
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-forest-700 px-3 py-1.5 font-semibold text-white hover:bg-forest-800"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Approve
                    </button>
                  )}
                  {rec.approval_status !== 'REJECTED' && (
                    <button
                      type="button"
                      onClick={() => {
                        setRemarks('');
                        setReviewModal({ recycler: rec, decision: 'REJECTED' });
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 font-semibold text-red-700 hover:bg-red-100"
                    >
                      <X className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {reviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleDecisionSubmit}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200 space-y-4"
          >
            <h3 className="text-lg font-bold text-slate-900">
              {reviewModal.decision === 'APPROVED' ? 'Approve Recycler' : 'Reject Recycler'}
            </h3>
            <p className="text-xs text-slate-500">
              Organization: <strong>{reviewModal.recycler.organization_name}</strong>
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Verification Remarks
              </label>
              <textarea
                rows={3}
                required={reviewModal.decision === 'REJECTED'}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Enter audit or rejection remarks..."
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewModal(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={`rounded-xl px-4 py-2 text-sm font-semibold text-white ${
                  reviewModal.decision === 'APPROVED'
                    ? 'bg-forest-700 hover:bg-forest-800'
                    : 'bg-red-600 hover:bg-red-700'
                }`}
              >
                {submitting ? 'Saving...' : `Confirm ${reviewModal.decision}`}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
