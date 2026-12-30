import React, { useEffect, useState } from 'react';
import { Eye, Search, UserPlus } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import { TableSkeleton } from '../../components/Skeleton';
import RequestDetailModal from '../../components/RequestDetailModal';

const STATUS_FILTERS = [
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

export default function AdminRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [detailRequestId, setDetailRequestId] = useState(null);

  const [assignModal, setAssignModal] = useState(null); // request
  const [matchingRecyclers, setMatchingRecyclers] = useState([]);
  const [loadingRecyclers, setLoadingRecyclers] = useState(false);
  const [selectedRecyclerId, setSelectedRecyclerId] = useState('');
  const [assignRemarks, setAssignRemarks] = useState('');
  const [assigning, setAssigning] = useState(false);

  const toast = useToast();

  const fetchRequests = async (page = 1) => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/requests', {
        params: { page, limit: 10, status: statusFilter, search },
      });
      setRequests(data.requests || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests(1);
  }, [statusFilter]);

  const openAssignModal = async (req) => {
    setAssignModal(req);
    setAssignRemarks('');
    setMatchingRecyclers([]);
    setSelectedRecyclerId('');
    setLoadingRecyclers(true);
    try {
      const catIds = [...new Set((req.items || []).map((i) => i.category_id).filter(Boolean))];
      const { data } = await api.get('/recyclers', {
        params: {
          city: req.city,
          pincode: req.pincode,
          categoryIds: catIds.join(','),
        },
      });
      const list = data.recyclers || [];
      setMatchingRecyclers(list);
      const preferredOther = list.find((r) => r.id !== req.assigned_recycler_id);
      setSelectedRecyclerId(
        preferredOther?.id ? String(preferredOther.id) : list[0]?.id ? String(list[0].id) : ''
      );
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoadingRecyclers(false);
    }
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!assignModal || !selectedRecyclerId) return;
    setAssigning(true);
    try {
      const { data } = await api.patch(`/admin/requests/${assignModal.id}/assign`, {
        recycler_id: Number(selectedRecyclerId),
        remarks: assignRemarks,
      });
      toast.success(data.message);
      setAssignModal(null);
      fetchRequests(pagination.page);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setAssigning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Collection Requests</h2>
        <p className="text-sm text-slate-500">
          Monitor every request, inspect full status history, and assign eligible approved recyclers.
        </p>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchRequests(1);
          }}
          className="flex flex-1 gap-2"
        >
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Request code, citizen, city, recycler..."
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
          {STATUS_FILTERS.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Request</th>
                  <th className="px-5 py-3">Citizen</th>
                  <th className="px-5 py-3">Location</th>
                  <th className="px-5 py-3">Assigned Recycler</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map((req) => {
                  const canAssign = [
                    'SUBMITTED',
                    'ASSIGNED',
                    'ACCEPTED',
                    'SCHEDULED',
                    'REJECTED',
                  ].includes(req.status);
                  return (
                    <tr key={req.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <div className="font-semibold text-slate-900">{req.request_code}</div>
                        <div className="text-xs text-slate-500">
                          {req.total_estimated_weight_kg} kg • {req.items?.length || 0} item(s)
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-medium text-slate-900">{req.user_name}</div>
                        <div className="text-xs text-slate-500">{req.user_email}</div>
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {req.city} - {req.pincode}
                      </td>
                      <td className="px-5 py-4 text-slate-700">
                        {req.recycler_name || <span className="text-amber-600 font-medium">Unassigned</span>}
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={req.status} />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex gap-2">
                          <button
                            type="button"
                            onClick={() => setDetailRequestId(req.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Review
                          </button>
                          {canAssign && (
                            <button
                              type="button"
                              onClick={() => openAssignModal(req)}
                              className="inline-flex items-center gap-1 rounded-lg bg-forest-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-forest-800"
                            >
                              <UserPlus className="h-3.5 w-3.5" />
                              {req.assigned_recycler_id ? 'Reassign' : 'Assign'}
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

      {/* Assign Recycler Modal */}
      {assignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleAssignSubmit}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-slate-200 space-y-4"
          >
            <h3 className="text-lg font-bold text-slate-900">
              Assign Eligible Recycler — {assignModal.request_code}
            </h3>
            <p className="text-xs text-slate-500">
              Location: {assignModal.city} ({assignModal.pincode}) • Ranked by location &amp; category match.
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Select Approved Recycler *
              </label>
              {loadingRecyclers ? (
                <div className="mt-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-500">
                  Loading approved recyclers...
                </div>
              ) : matchingRecyclers.length === 0 ? (
                <div className="mt-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800">
                  No approved recyclers found. Approve a recycler in Recycler Management first.
                </div>
              ) : (
                <select
                  required
                  value={selectedRecyclerId}
                  onChange={(e) => setSelectedRecyclerId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  {matchingRecyclers.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.organization_name} — {r.city} ({r.pincode}) [Match: {r.match_score}%]
                      {r.id === assignModal.assigned_recycler_id ? ' (Currently Assigned)' : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Assignment Remarks</label>
              <input
                type="text"
                value={assignRemarks}
                onChange={(e) => setAssignRemarks(e.target.value)}
                placeholder="Optional instructions for the recycler..."
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAssignModal(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={assigning || !selectedRecyclerId}
                className="rounded-xl bg-forest-700 px-4 py-2 text-sm font-semibold text-white hover:bg-forest-800 disabled:opacity-60"
              >
                {assigning ? 'Assigning...' : 'Confirm Assignment'}
              </button>
            </div>
          </form>
        </div>
      )}

      <RequestDetailModal
        requestId={detailRequestId}
        onClose={() => setDetailRequestId(null)}
        onUpdated={() => fetchRequests(pagination.page)}
        onAssignRecycler={(req) => openAssignModal(req)}
      />
    </div>
  );
}
