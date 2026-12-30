import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, CheckCircle2, MapPin, Package, Recycle, Truck, X } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import StatusBadge from './StatusBadge';
import RequestTimeline from './RequestTimeline';

export default function RequestDetailModal({ requestId, onClose, onUpdated, onAssignRecycler }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [confirmingSchedule, setConfirmingSchedule] = useState(false);
  const { user } = useAuth();
  const toast = useToast();

  useEffect(() => {
    if (!requestId) return;
    let active = true;
    setLoading(true);
    api
      .get(`/requests/${requestId}`)
      .then(({ data }) => {
        if (active) setDetail(data.request);
      })
      .catch((err) => {
        toast.error(getErrorMessage(err, 'Failed to load request details'));
        onClose();
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [requestId]);

  const handleConfirmSchedule = async () => {
    if (!detail?.pickup_schedule) return;
    setConfirmingSchedule(true);
    try {
      await api.patch(`/pickups/${detail.pickup_schedule.id}`, {
        schedule_status: 'CONFIRMED',
      });
      toast.success('Pickup schedule confirmed!');
      const { data } = await api.get(`/requests/${requestId}`);
      setDetail(data.request);
      onUpdated?.();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setConfirmingSchedule(false);
    }
  };

  if (!requestId) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              {detail ? `Request ${detail.request_code}` : 'Loading Request...'}
            </h3>
            {detail && (
              <p className="text-xs text-slate-500">
                Submitted on {new Date(detail.created_at).toLocaleString()}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {user?.role === 'ADMIN' &&
              detail &&
              ['SUBMITTED', 'ASSIGNED', 'ACCEPTED', 'SCHEDULED', 'REJECTED'].includes(
                detail.status
              ) &&
              onAssignRecycler && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onAssignRecycler(detail);
                  }}
                  className="rounded-xl bg-forest-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-forest-800"
                >
                  {detail.assigned_recycler_id ? 'Reassign Recycler' : 'Assign Recycler'}
                </button>
              )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Close modal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="p-6">
          {loading ? (
            <div className="space-y-4">
              <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
              <div className="h-32 animate-pulse rounded-xl bg-slate-100" />
              <div className="h-40 animate-pulse rounded-xl bg-slate-100" />
            </div>
          ) : (
            detail && (
              <div className="space-y-6">
                {/* Summary Strip */}
                <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-3">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" />
                    <div>
                      <p className="text-xs font-medium text-slate-500">Pickup Location</p>
                      <p className="text-sm font-medium text-slate-900">{detail.pickup_address}</p>
                      <p className="text-xs text-slate-600">
                        {detail.city} - {detail.pincode}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" />
                    <div>
                      <p className="text-xs font-medium text-slate-500">Preferred Pickup Date</p>
                      <p className="text-sm font-medium text-slate-900">
                        {String(detail.preferred_pickup_date).slice(0, 10)}
                      </p>
                      <p className="text-xs text-slate-600">
                        Est. Weight: {detail.total_estimated_weight_kg} kg
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Recycle className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" />
                    <div>
                      <p className="text-xs font-medium text-slate-500">Assigned Recycler</p>
                      <p className="text-sm font-medium text-slate-900">
                        {detail.recycler_name || 'Not assigned yet'}
                      </p>
                      {detail.recycler_phone && (
                        <p className="text-xs text-slate-600">{detail.recycler_phone}</p>
                      )}
                    </div>
                  </div>
                </div>

                {detail.additional_notes && (
                  <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-sm text-slate-700">
                    <span className="font-semibold text-slate-900">Notes: </span>
                    {detail.additional_notes}
                  </div>
                )}

                {/* Items List */}
                <div>
                  <h4 className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-slate-800">
                    <Package className="h-4 w-4 text-forest-700" />
                    E-Waste Items ({detail.items?.length || 0})
                  </h4>
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="min-w-full divide-y divide-slate-200 text-sm">
                      <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                        <tr>
                          <th className="px-4 py-2.5">Item</th>
                          <th className="px-4 py-2.5">Category</th>
                          <th className="px-4 py-2.5">Condition</th>
                          <th className="px-4 py-2.5 text-right">Qty</th>
                          <th className="px-4 py-2.5 text-right">Est. Weight</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {detail.items?.map((item) => (
                          <tr key={item.id}>
                            <td className="px-4 py-2.5 font-medium text-slate-900">{item.item_name}</td>
                            <td className="px-4 py-2.5 text-slate-600">{item.category_name}</td>
                            <td className="px-4 py-2.5">
                              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                                {item.item_condition.replace(/_/g, ' ')}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 text-right text-slate-700">{item.quantity}</td>
                            <td className="px-4 py-2.5 text-right font-medium text-slate-900">
                              {item.estimated_weight_kg} kg
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Pickup Schedule */}
                {detail.pickup_schedule && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <Truck className="h-4 w-4 text-amber-700" />
                        <h4 className="text-sm font-semibold text-slate-900">Pickup Schedule</h4>
                        <StatusBadge status={detail.pickup_schedule.schedule_status} />
                      </div>
                      {user?.role === 'USER' &&
                        detail.pickup_schedule.schedule_status === 'PROPOSED' && (
                          <button
                            type="button"
                            onClick={handleConfirmSchedule}
                            disabled={confirmingSchedule}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-forest-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-forest-800 disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {confirmingSchedule ? 'Confirming...' : 'Confirm Pickup Slot'}
                          </button>
                        )}
                    </div>
                    <div className="mt-3 grid grid-cols-1 gap-2 text-sm text-slate-700 sm:grid-cols-3">
                      <p>
                        <span className="text-slate-500">Date:</span>{' '}
                        <strong>{String(detail.pickup_schedule.proposed_date).slice(0, 10)}</strong>
                      </p>
                      <p>
                        <span className="text-slate-500">Time Slot:</span>{' '}
                        <strong>{detail.pickup_schedule.proposed_time_slot}</strong>
                      </p>
                      {detail.pickup_schedule.collector_name && (
                        <p>
                          <span className="text-slate-500">Collector:</span>{' '}
                          <strong>{detail.pickup_schedule.collector_name}</strong>
                          {detail.pickup_schedule.vehicle_number &&
                            ` (${detail.pickup_schedule.vehicle_number})`}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Recycling Record */}
                {detail.recycling_record && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-emerald-950">
                        Verified Recycling Breakdown
                      </h4>
                      {detail.points_awarded > 0 && (
                        <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                          +{detail.points_awarded} Green Points
                        </span>
                      )}
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <div className="rounded-lg bg-white p-2.5 shadow-xs">
                        <p className="text-xs text-slate-500">Received</p>
                        <p className="text-base font-bold text-slate-900">
                          {detail.recycling_record.received_weight_kg} kg
                        </p>
                      </div>
                      <div className="rounded-lg bg-white p-2.5 shadow-xs">
                        <p className="text-xs text-slate-500">Reusable</p>
                        <p className="text-base font-bold text-emerald-700">
                          {detail.recycling_record.reusable_weight_kg} kg
                        </p>
                      </div>
                      <div className="rounded-lg bg-white p-2.5 shadow-xs">
                        <p className="text-xs text-slate-500">Recycled</p>
                        <p className="text-base font-bold text-forest-700">
                          {detail.recycling_record.recycled_weight_kg} kg
                        </p>
                      </div>
                      <div className="rounded-lg bg-white p-2.5 shadow-xs">
                        <p className="text-xs text-slate-500">Safe Disposal</p>
                        <p className="text-base font-bold text-amber-700">
                          {detail.recycling_record.safe_disposal_weight_kg} kg
                        </p>
                      </div>
                    </div>
                    {detail.recycling_record.processing_notes && (
                      <p className="mt-3 text-xs text-slate-700">
                        <strong>Processing Notes:</strong> {detail.recycling_record.processing_notes}
                      </p>
                    )}
                  </div>
                )}

                {/* Visual Lifecycle Timeline */}
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <RequestTimeline currentStatus={detail.status} history={detail.history || []} />
                </div>
              </div>
            )
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
