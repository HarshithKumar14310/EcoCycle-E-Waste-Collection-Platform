import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, PlusCircle, Search, XCircle } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import { TableSkeleton } from '../../components/Skeleton';
import EmptyState from '../../components/EmptyState';
import ConfirmDialog from '../../components/ConfirmDialog';
import RequestDetailModal from '../../components/RequestDetailModal';

const STATUS_OPTIONS = [
  'ALL',
  'SUBMITTED',
  'ASSIGNED',
  'ACCEPTED',
  'SCHEDULED',
  'COLLECTED',
  'PROCESSING',
  'COMPLETED',
  'REJECTED',
  'CANCELLED',
];

const CANCELLABLE_STATUSES = ['SUBMITTED', 'ASSIGNED', 'ACCEPTED', 'SCHEDULED'];

export default function MyRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedRequestId, setSelectedRequestId] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const toast = useToast();

  const fetchRequests = async (page = 1) => {
    setLoading(true);
    try {
      const { data } = await api.get('/requests/my', {
        params: { page, limit: 8, status: statusFilter, search },
      });
      setRequests(data.requests || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to fetch your requests.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests(1);
  }, [statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchRequests(1);
  };

  const handleCancelConfirm = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const { data } = await api.patch(`/requests/${cancelTarget.id}/cancel`, {
        remarks: 'Cancelled by user from My Requests.',
      });
      toast.success(data.message);
      setCancelTarget(null);
      fetchRequests(pagination.page);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Unable to cancel request.'));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">My Collection Requests</h2>
          <p className="text-sm text-slate-500">
            Track status transitions, confirm pickup schedules, or cancel eligible requests.
          </p>
        </div>
        <Link
          to="/user/submit"
          className="inline-flex items-center gap-2 rounded-xl bg-forest-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest-800"
        >
          <PlusCircle className="h-4 w-4" />
          New Request
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <form onSubmit={handleSearchSubmit} className="flex flex-1 gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search code, item, city..."
              className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-forest-700 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Search
          </button>
        </form>

        <div className="flex items-center gap-2">
          <label htmlFor="status-filter" className="text-xs font-semibold text-slate-500">
            Status:
          </label>
          <select
            id="status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-forest-700 focus:outline-none"
          >
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : requests.length === 0 ? (
        <EmptyState
          title="No matching requests found"
          description="Try adjusting your status filter or submit a new e-waste collection request."
        />
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Request ID</th>
                  <th className="px-5 py-3">Item Details</th>
                  <th className="px-5 py-3">Submitted</th>
                  <th className="px-5 py-3">Assigned Recycler</th>
                  <th className="px-5 py-3">Pickup Date</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map((req) => {
                  const canCancel = CANCELLABLE_STATUSES.includes(req.status);
                  const itemText =
                    req.items?.map((i) => `${i.item_name} (x${i.quantity})`).join(', ') ||
                    `${req.total_estimated_weight_kg} kg`;

                  return (
                    <tr key={req.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4 font-semibold text-slate-900">
                        <div>{req.request_code}</div>
                        <div className="text-xs font-normal text-slate-500">
                          {req.total_estimated_weight_kg} kg • {req.city}
                        </div>
                      </td>
                      <td className="max-w-xs px-5 py-4 text-slate-700">
                        <p className="line-clamp-2">{itemText}</p>
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {new Date(req.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-4 text-slate-700">
                        {req.recycler_name || <span className="text-slate-400">Unassigned</span>}
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {req.scheduled_date ? (
                          <div>
                            <span className="font-medium text-slate-900">
                              {String(req.scheduled_date).slice(0, 10)}
                            </span>
                            <div className="text-xs text-slate-500">{req.scheduled_time_slot}</div>
                          </div>
                        ) : (
                          String(req.preferred_pickup_date).slice(0, 10)
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={req.status} />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedRequestId(req.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </button>
                          {canCancel && (
                            <button
                              type="button"
                              onClick={() => setCancelTarget(req)}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Cancel
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-600">
              <span>
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => fetchRequests(pagination.page - 1)}
                  className="rounded-lg border border-slate-300 px-3 py-1 font-medium disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => fetchRequests(pagination.page + 1)}
                  className="rounded-lg border border-slate-300 px-3 py-1 font-medium disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <RequestDetailModal
        requestId={selectedRequestId}
        onClose={() => setSelectedRequestId(null)}
        onUpdated={() => fetchRequests(pagination.page)}
      />

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel Collection Request"
        message={`Are you sure you want to cancel request ${cancelTarget?.request_code}? This action cannot be undone.`}
        confirmLabel="Yes, Cancel Request"
        loading={cancelling}
        onCancel={() => setCancelTarget(null)}
        onConfirm={handleCancelConfirm}
      />
    </div>
  );
}
