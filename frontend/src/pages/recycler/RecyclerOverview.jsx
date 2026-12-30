import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Inbox,
  Scale,
} from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import { CardGridSkeleton, TableSkeleton } from '../../components/Skeleton';

export default function RecyclerOverview() {
  const { recyclerProfile } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    api
      .get('/recycler/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <CardGridSkeleton count={5} />
        <TableSkeleton rows={4} />
      </div>
    );
  }

  const approvalStatus = data?.approvalStatus || recyclerProfile?.approval_status || 'PENDING';
  const stats = data?.stats || {};
  const recent = data?.recentRequests || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            {recyclerProfile?.organization_name || 'Recycler Dashboard'}
          </h2>
          <p className="text-sm text-slate-500">
            Manage incoming assignments, doorstep pickup schedules, and material recovery logs.
          </p>
        </div>
        <StatusBadge status={approvalStatus} className="self-start px-3 py-1 text-xs" />
      </div>

      {approvalStatus !== 'APPROVED' && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-bold">
              Organization Approval Status: {approvalStatus}
            </p>
            <p className="mt-1 text-xs text-amber-800">
              {approvalStatus === 'PENDING'
                ? 'Your recycler application is awaiting administrator verification. Operational request handling is disabled until approved.'
                : `Your application was rejected. ${data?.approvalRemarks || 'Please review your Organization Profile and contact support.'}`}
            </p>
          </div>
        </div>
      )}

      {/* Required 5 Recycler Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard
          title="Total Assigned"
          value={stats.totalAssigned ?? 0}
          icon={ClipboardCheck}
          accent="forest"
        />
        <StatCard
          title="Pending Approvals"
          value={stats.pendingApprovals ?? 0}
          subtitle="Awaiting accept/reject"
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="Scheduled Pickups"
          value={stats.scheduledPickups ?? 0}
          icon={CalendarClock}
          accent="blue"
        />
        <StatCard
          title="Completed"
          value={stats.completedCollections ?? 0}
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Material Collected"
          value={`${stats.totalMaterialCollectedKg ?? 0} kg`}
          subtitle={`${stats.totalRecycledKg ?? 0} kg recycled`}
          icon={Scale}
          accent="forest"
        />
      </div>

      {approvalStatus === 'APPROVED' && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <h3 className="text-base font-bold text-slate-900">Recent Assigned Requests</h3>
            <Link
              to="/recycler/incoming"
              className="inline-flex items-center gap-1 text-xs font-semibold text-forest-700 hover:underline"
            >
              <Inbox className="h-3.5 w-3.5" />
              Manage Requests
            </Link>
          </div>

          {recent.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No requests assigned to your facility yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-6 py-3">Request ID</th>
                    <th className="px-6 py-3">Citizen</th>
                    <th className="px-6 py-3">Location</th>
                    <th className="px-6 py-3">Est. Weight</th>
                    <th className="px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recent.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-3.5 font-semibold text-slate-900">{r.request_code}</td>
                      <td className="px-6 py-3.5 text-slate-700">{r.user_name}</td>
                      <td className="px-6 py-3.5 text-slate-600">
                        {r.city} ({r.pincode})
                      </td>
                      <td className="px-6 py-3.5 font-medium text-slate-900">
                        {r.total_estimated_weight_kg} kg
                      </td>
                      <td className="px-6 py-3.5">
                        <StatusBadge status={r.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
