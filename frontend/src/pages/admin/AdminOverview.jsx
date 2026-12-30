import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  Scale,
  Users,
} from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import { CardGridSkeleton, TableSkeleton } from '../../components/Skeleton';

export default function AdminOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <CardGridSkeleton count={6} />
        <TableSkeleton rows={4} />
      </div>
    );
  }

  const stats = data?.stats || {};
  const pendingRecyclers = data?.pendingRecyclers || [];
  const recentRequests = data?.recentRequests || [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Administrator Dashboard</h2>
        <p className="text-sm text-slate-500">
          Platform-wide oversight of users, recycler approvals, collection workflows, and verified weights.
        </p>
      </div>

      {/* Required 6 Admin Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Total Users"
          value={stats.totalUsers ?? 0}
          subtitle="Registered citizens & businesses"
          icon={Users}
          accent="forest"
        />
        <StatCard
          title="Total Recyclers"
          value={stats.totalRecyclers ?? 0}
          subtitle={`${stats.approvedRecyclers ?? 0} approved partners`}
          icon={Building2}
          accent="blue"
        />
        <StatCard
          title="Pending Recycler Approvals"
          value={stats.pendingRecyclerApprovals ?? 0}
          subtitle="Applications awaiting review"
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="Total Collection Requests"
          value={stats.totalRequests ?? 0}
          subtitle={`${stats.unassignedRequests ?? 0} awaiting assignment`}
          icon={ClipboardList}
          accent="slate"
        />
        <StatCard
          title="Completed Collections"
          value={stats.completedCollections ?? 0}
          subtitle="Verified end-to-end"
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Total E-Waste Collected"
          value={`${stats.totalCollectedKg ?? 0} kg`}
          subtitle={`${stats.totalRecycledKg ?? 0} kg recycled • ${stats.totalReusableKg ?? 0} kg reusable`}
          icon={Scale}
          accent="forest"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Pending Recycler Applications */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <h3 className="text-base font-bold text-slate-900">Pending Recycler Approvals</h3>
            <Link to="/admin/recyclers" className="text-xs font-semibold text-forest-700 hover:underline">
              Review All
            </Link>
          </div>
          {pendingRecyclers.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500">
              No pending recycler applications.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingRecyclers.map((rec) => (
                <div key={rec.id} className="flex items-center justify-between gap-3 px-6 py-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{rec.organization_name}</p>
                    <p className="text-xs text-slate-500">
                      {rec.city} ({rec.pincode}) • {rec.full_name} ({rec.email})
                    </p>
                  </div>
                  <Link
                    to="/admin/recyclers"
                    className="rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 border border-amber-200 hover:bg-amber-100"
                  >
                    Review
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Requests */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <h3 className="text-base font-bold text-slate-900">Recent Collection Requests</h3>
            <Link to="/admin/requests" className="text-xs font-semibold text-forest-700 hover:underline">
              Manage Requests
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {recentRequests.map((req) => (
              <div key={req.id} className="flex items-center justify-between gap-3 px-6 py-3.5">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {req.request_code} • {req.user_name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {req.city} ({req.total_estimated_weight_kg} kg) •{' '}
                    {req.recycler_name || 'Unassigned'}
                  </p>
                </div>
                <StatusBadge status={req.status} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
