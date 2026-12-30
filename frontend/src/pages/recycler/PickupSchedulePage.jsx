import React, { useEffect, useState } from 'react';
import { CalendarClock, CheckCircle2, Truck } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import { TableSkeleton } from '../../components/Skeleton';
import EmptyState from '../../components/EmptyState';

export default function PickupSchedulePage() {
  const { recyclerProfile } = useAuth();
  const isApproved = recyclerProfile?.approval_status === 'APPROVED';
  const [pickups, setPickups] = useState([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const fetchPickups = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/pickups');
      setPickups(data.pickups || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPickups();
  }, []);

  const updateScheduleStatus = async (pickupId, schedule_status) => {
    try {
      const { data } = await api.patch(`/pickups/${pickupId}`, { schedule_status });
      toast.success(data.message);
      fetchPickups();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Pickup Schedule</h2>
        <p className="text-sm text-slate-500">
          Coordinate confirmed pickup dates, dispatch vehicles, and mark collections completed.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : pickups.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No pickup schedules yet"
          description="Accept an incoming request and propose a pickup date & time slot to schedule a collection."
        />
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Request</th>
                  <th className="px-5 py-3">Citizen &amp; Address</th>
                  <th className="px-5 py-3">Date &amp; Slot</th>
                  <th className="px-5 py-3">Collector</th>
                  <th className="px-5 py-3">Schedule Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pickups.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4 font-semibold text-slate-900">
                      <div>{p.request_code}</div>
                      <div className="text-xs font-normal text-slate-500">
                        {p.total_estimated_weight_kg} kg
                      </div>
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      <div className="font-medium">{p.user_name}</div>
                      <div className="text-xs text-slate-500">
                        {p.pickup_address}, {p.city} - {p.pincode}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      <div className="font-semibold">{String(p.proposed_date).slice(0, 10)}</div>
                      <div className="text-xs text-slate-500">{p.proposed_time_slot}</div>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-600">
                      {p.collector_name ? (
                        <div>
                          <div className="font-medium text-slate-800">{p.collector_name}</div>
                          <div>{p.vehicle_number || p.collector_phone}</div>
                        </div>
                      ) : (
                        <span className="text-slate-400">Not assigned</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={p.schedule_status} />
                    </td>
                    <td className="px-5 py-4 text-right">
                      {isApproved && (
                        <div className="inline-flex flex-wrap justify-end gap-2">
                          {p.schedule_status === 'PROPOSED' && (
                            <button
                              type="button"
                              onClick={() => updateScheduleStatus(p.id, 'CONFIRMED')}
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-forest-700 hover:bg-emerald-100"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Confirm
                            </button>
                          )}
                          {(p.schedule_status === 'CONFIRMED' || p.schedule_status === 'PROPOSED') && (
                            <button
                              type="button"
                              onClick={() => updateScheduleStatus(p.id, 'IN_TRANSIT')}
                              className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                            >
                              <Truck className="h-3.5 w-3.5" />
                              In Transit
                            </button>
                          )}
                          {p.schedule_status !== 'COLLECTED' && p.schedule_status !== 'CANCELLED' && (
                            <button
                              type="button"
                              onClick={() => updateScheduleStatus(p.id, 'COLLECTED')}
                              className="rounded-lg bg-forest-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-forest-800"
                            >
                              Mark Collected
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
