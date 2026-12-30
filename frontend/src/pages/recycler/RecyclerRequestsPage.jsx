import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  Check,
  Eye,
  PackageCheck,
  Recycle,
  X,
} from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import { TableSkeleton } from '../../components/Skeleton';
import EmptyState from '../../components/EmptyState';
import RequestDetailModal from '../../components/RequestDetailModal';

export default function RecyclerRequestsPage({ mode = 'all' }) {
  const { recyclerProfile } = useAuth();
  const isApproved = recyclerProfile?.approval_status === 'APPROVED';
  const toast = useToast();

  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState(mode === 'incoming' ? 'ASSIGNED' : 'ALL');
  const [loading, setLoading] = useState(true);
  const [detailRequestId, setDetailRequestId] = useState(null);

  // Action Modals
  const [decisionModal, setDecisionModal] = useState(null); // { request, decision }
  const [decisionRemarks, setDecisionRemarks] = useState('');

  const [scheduleModal, setScheduleModal] = useState(null); // request
  const [scheduleForm, setScheduleForm] = useState({
    proposed_date: '',
    proposed_time_slot: '10:00 AM - 12:00 PM',
    collector_name: '',
    collector_phone: '',
    vehicle_number: '',
    notes: '',
  });

  const [recordModal, setRecordModal] = useState(null); // request
  const [recordForm, setRecordForm] = useState({
    received_weight_kg: '',
    reusable_weight_kg: '0',
    recycled_weight_kg: '',
    safe_disposal_weight_kg: '0',
    processing_notes: '',
  });

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setStatusFilter(mode === 'incoming' ? 'ASSIGNED' : 'ALL');
  }, [mode]);

  const fetchRequests = async () => {
    if (!isApproved) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.get('/recycler/requests', {
        params: { status: statusFilter, limit: 30 },
      });
      setRequests(data.requests || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, [statusFilter, isApproved]);

  const handleDecisionSubmit = async (e) => {
    e.preventDefault();
    if (!decisionModal) return;
    setSubmitting(true);
    try {
      const { data } = await api.patch(`/recycler/requests/${decisionModal.request.id}/decision`, {
        decision: decisionModal.decision,
        remarks: decisionRemarks,
      });
      toast.success(data.message);
      setDecisionModal(null);
      setDecisionRemarks('');
      fetchRequests();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const openScheduleModal = (req) => {
    setScheduleForm({
      proposed_date: String(req.preferred_pickup_date).slice(0, 10),
      proposed_time_slot: '10:00 AM - 12:00 PM',
      collector_name: '',
      collector_phone: '',
      vehicle_number: '',
      notes: '',
    });
    setScheduleModal(req);
  };

  const handleScheduleSubmit = async (e) => {
    e.preventDefault();
    if (!scheduleModal) return;
    setSubmitting(true);
    try {
      const { data } = await api.post('/pickups', {
        request_id: scheduleModal.id,
        ...scheduleForm,
      });
      toast.success(data.message);
      setScheduleModal(null);
      fetchRequests();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkStatus = async (reqId, status) => {
    try {
      const { data } = await api.patch(`/recycler/requests/${reqId}/status`, {
        status,
        remarks: `Marked as ${status} by recycler.`,
      });
      toast.success(data.message);
      fetchRequests();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const openRecordModal = (req) => {
    const est = Number(req.total_estimated_weight_kg || 1);
    setRecordForm({
      received_weight_kg: String(est),
      reusable_weight_kg: '0',
      recycled_weight_kg: String(est),
      safe_disposal_weight_kg: '0',
      processing_notes: '',
    });
    setRecordModal(req);
  };

  const handleRecordSubmit = async (e) => {
    e.preventDefault();
    if (!recordModal) return;
    const recvd = Number(recordForm.received_weight_kg);
    const reuse = Number(recordForm.reusable_weight_kg || 0);
    const recyc = Number(recordForm.recycled_weight_kg || 0);
    const disp = Number(recordForm.safe_disposal_weight_kg || 0);
    if (reuse + recyc + disp > recvd + 0.01) {
      toast.error('Reusable + Recycled + Safe Disposal cannot exceed Received weight.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/recycling/records', {
        request_id: recordModal.id,
        received_weight_kg: recvd,
        reusable_weight_kg: reuse,
        recycled_weight_kg: recyc,
        safe_disposal_weight_kg: disp,
        processing_notes: recordForm.processing_notes,
      });
      toast.success(data.message);
      setRecordModal(null);
      fetchRequests();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (!isApproved) {
    return (
      <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6 text-amber-900">
        <div className="flex items-center gap-2 font-bold">
          <AlertTriangle className="h-5 w-5 text-amber-600" />
          Account Pending Administrator Approval
        </div>
        <p className="mt-2 text-sm">
          Only approved recyclers can view and manage e-waste collection requests. Current status:{' '}
          <strong>{recyclerProfile?.approval_status || 'PENDING'}</strong>.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            {mode === 'incoming' ? 'Incoming E-Waste Requests' : 'Assigned Collection Requests'}
          </h2>
          <p className="text-sm text-slate-500">
            Review items, accept or reject requests, schedule pickups, and log recovery weights.
          </p>
        </div>

        {mode !== 'incoming' && (
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium"
          >
            <option value="ALL">All Statuses</option>
            <option value="ASSIGNED">ASSIGNED</option>
            <option value="ACCEPTED">ACCEPTED</option>
            <option value="SCHEDULED">SCHEDULED</option>
            <option value="COLLECTED">COLLECTED</option>
            <option value="PROCESSING">PROCESSING</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="REJECTED">REJECTED</option>
          </select>
        )}
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : requests.length === 0 ? (
        <EmptyState
          title={mode === 'incoming' ? 'No incoming requests awaiting decision' : 'No assigned requests found'}
          description="Requests assigned to your organization will appear here."
        />
      ) : (
        <div className="space-y-4">
          {requests.map((req) => (
            <div
              key={req.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-base font-bold text-slate-900">{req.request_code}</span>
                    <StatusBadge status={req.status} />
                    <span className="text-xs font-medium text-slate-500">
                      Est. {req.total_estimated_weight_kg} kg
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-700">
                    <strong>{req.user_name}</strong> ({req.user_phone || req.user_email}) •{' '}
                    {req.pickup_address}, {req.city} - {req.pincode}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Preferred date: {String(req.preferred_pickup_date).slice(0, 10)}
                    {req.scheduled_date &&
                      ` | Scheduled: ${String(req.scheduled_date).slice(0, 10)} (${req.scheduled_time_slot})`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDetailRequestId(req.id)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Details
                  </button>

                  {req.status === 'ASSIGNED' && (
                    <>
                      <button
                        type="button"
                        onClick={() => setDecisionModal({ request: req, decision: 'ACCEPT' })}
                        className="inline-flex items-center gap-1 rounded-xl bg-forest-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-forest-800"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => setDecisionModal({ request: req, decision: 'REJECT' })}
                        className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                      >
                        <X className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    </>
                  )}

                  {req.status === 'ACCEPTED' && (
                    <button
                      type="button"
                      onClick={() => openScheduleModal(req)}
                      className="inline-flex items-center gap-1 rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                    >
                      <CalendarPlus className="h-3.5 w-3.5" />
                      Propose Pickup
                    </button>
                  )}

                  {req.status === 'SCHEDULED' && (
                    <button
                      type="button"
                      onClick={() => handleMarkStatus(req.id, 'COLLECTED')}
                      className="inline-flex items-center gap-1 rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                    >
                      <PackageCheck className="h-3.5 w-3.5" />
                      Mark Collected
                    </button>
                  )}

                  {req.status === 'COLLECTED' && (
                    <button
                      type="button"
                      onClick={() => handleMarkStatus(req.id, 'PROCESSING')}
                      className="inline-flex items-center gap-1 rounded-xl border border-purple-200 bg-purple-50 px-3 py-1.5 text-xs font-semibold text-purple-700 hover:bg-purple-100"
                    >
                      Start Processing
                    </button>
                  )}

                  {(req.status === 'COLLECTED' || req.status === 'PROCESSING') && (
                    <button
                      type="button"
                      onClick={() => openRecordModal(req)}
                      className="inline-flex items-center gap-1 rounded-xl bg-forest-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-forest-800"
                    >
                      <Recycle className="h-3.5 w-3.5" />
                      Record Processing &amp; Complete
                    </button>
                  )}
                </div>
              </div>

              {/* Items Pills */}
              <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                {req.items?.map((item) => (
                  <span
                    key={item.id}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700"
                  >
                    <strong>{item.item_name}</strong> • {item.category_name} • Qty {item.quantity} •{' '}
                    {item.estimated_weight_kg} kg
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Decision Modal */}
      {decisionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleDecisionSubmit}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200 space-y-4"
          >
            <h3 className="text-lg font-bold text-slate-900">
              {decisionModal.decision === 'ACCEPT' ? 'Accept Request' : 'Reject Request'} —{' '}
              {decisionModal.request.request_code}
            </h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Remarks</label>
              <textarea
                rows={3}
                value={decisionRemarks}
                onChange={(e) => setDecisionRemarks(e.target.value)}
                placeholder={
                  decisionModal.decision === 'ACCEPT'
                    ? 'Optional confirmation note...'
                    : 'Reason for rejecting (e.g., vehicle capacity, outside service zone)...'
                }
                required={decisionModal.decision === 'REJECT'}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDecisionModal(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={`rounded-xl px-4 py-2 text-sm font-semibold text-white ${
                  decisionModal.decision === 'ACCEPT'
                    ? 'bg-forest-700 hover:bg-forest-800'
                    : 'bg-red-600 hover:bg-red-700'
                }`}
              >
                {submitting ? 'Submitting...' : `Confirm ${decisionModal.decision}`}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Propose Pickup Schedule Modal */}
      {scheduleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleScheduleSubmit}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-slate-200 space-y-4"
          >
            <h3 className="text-lg font-bold text-slate-900">
              Propose Pickup Schedule — {scheduleModal.request_code}
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Pickup Date *</label>
                <input
                  type="date"
                  required
                  value={scheduleForm.proposed_date}
                  onChange={(e) => setScheduleForm((p) => ({ ...p, proposed_date: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Time Slot *</label>
                <select
                  value={scheduleForm.proposed_time_slot}
                  onChange={(e) =>
                    setScheduleForm((p) => ({ ...p, proposed_time_slot: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option>09:00 AM - 11:00 AM</option>
                  <option>10:00 AM - 12:00 PM</option>
                  <option>12:00 PM - 02:00 PM</option>
                  <option>02:00 PM - 04:00 PM</option>
                  <option>04:00 PM - 06:00 PM</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Collector Name</label>
                <input
                  type="text"
                  value={scheduleForm.collector_name}
                  onChange={(e) =>
                    setScheduleForm((p) => ({ ...p, collector_name: e.target.value }))
                  }
                  placeholder="Driver / Technician name"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Collector Phone</label>
                <input
                  type="text"
                  value={scheduleForm.collector_phone}
                  onChange={(e) =>
                    setScheduleForm((p) => ({ ...p, collector_phone: e.target.value }))
                  }
                  placeholder="+91-..."
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">Vehicle Number</label>
                <input
                  type="text"
                  value={scheduleForm.vehicle_number}
                  onChange={(e) =>
                    setScheduleForm((p) => ({ ...p, vehicle_number: e.target.value }))
                  }
                  placeholder="KA-01-EC-4410"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">Notes</label>
                <input
                  type="text"
                  value={scheduleForm.notes}
                  onChange={(e) => setScheduleForm((p) => ({ ...p, notes: e.target.value }))}
                  placeholder="Pickup instructions..."
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setScheduleModal(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-forest-700 px-4 py-2 text-sm font-semibold text-white hover:bg-forest-800"
              >
                {submitting ? 'Saving...' : 'Save Pickup Schedule'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Record Recycling Modal */}
      {recordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleRecordSubmit}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-slate-200 space-y-4"
          >
            <h3 className="text-lg font-bold text-slate-900">
              Record Material Quantities — {recordModal.request_code}
            </h3>
            <p className="text-xs text-slate-500">
              Log actual received weight and material recovery breakdown. Completing this marks the
              request as COMPLETED and awards Green Points to the user.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Received Weight (kg) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.1"
                  required
                  value={recordForm.received_weight_kg}
                  onChange={(e) =>
                    setRecordForm((p) => ({ ...p, received_weight_kg: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Reusable Weight (kg)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={recordForm.reusable_weight_kg}
                  onChange={(e) =>
                    setRecordForm((p) => ({ ...p, reusable_weight_kg: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Recycled Weight (kg) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={recordForm.recycled_weight_kg}
                  onChange={(e) =>
                    setRecordForm((p) => ({ ...p, recycled_weight_kg: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Safe Disposal Weight (kg)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={recordForm.safe_disposal_weight_kg}
                  onChange={(e) =>
                    setRecordForm((p) => ({ ...p, safe_disposal_weight_kg: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Processing Notes</label>
              <textarea
                rows={3}
                value={recordForm.processing_notes}
                onChange={(e) =>
                  setRecordForm((p) => ({ ...p, processing_notes: e.target.value }))
                }
                placeholder="Describe salvaged components, metals recovered, and hazardous disposal..."
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRecordModal(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-forest-700 px-4 py-2 text-sm font-semibold text-white hover:bg-forest-800"
              >
                {submitting ? 'Completing...' : 'Save & Mark Completed'}
              </button>
            </div>
          </form>
        </div>
      )}

      <RequestDetailModal
        requestId={detailRequestId}
        onClose={() => setDetailRequestId(null)}
        onUpdated={fetchRequests}
      />
    </div>
  );
}
