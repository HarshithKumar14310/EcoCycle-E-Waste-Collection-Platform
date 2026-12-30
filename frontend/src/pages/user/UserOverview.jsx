import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Clock,
  Eye,
  Package,
  PlusCircle,
  Scale,
} from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import { CardGridSkeleton, TableSkeleton } from '../../components/Skeleton';
import EmptyState from '../../components/EmptyState';
import RequestDetailModal from '../../components/RequestDetailModal';

export default function UserOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedRequestId, setSelectedRequestId] = useState(null);
  const toast = useToast();

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const res = await api.get('/users/dashboard');
      setData(res.data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load dashboard overview.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <CardGridSkeleton count={4} />
        <TableSkeleton rows={4} />
      </div>
    );
  }

  const stats = data?.stats || {};
  const recentRequests = data?.recentRequests || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Dashboard Overview</h2>
          <p className="text-sm text-slate-500">
            Track your e-waste collection requests, pickup schedules, and verified recycling impact.
          </p>
        </div>
        <Link
          to="/user/submit"
          className="inline-flex items-center gap-2 rounded-xl bg-forest-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-forest-800"
        >
          <PlusCircle className="h-4 w-4" />
          Submit E-Waste
        </Link>
      </div>

      {/* Required 4 User Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Submitted Requests"
          value={stats.totalRequests ?? 0}
          subtitle="All collection requests"
          icon={Package}
          accent="forest"
        />
        <StatCard
          title="Pending Requests"
          value={stats.pendingRequests ?? 0}
          subtitle="Active pickups in progress"
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="Completed Collections"
          value={stats.completedCollections ?? 0}
          subtitle={`${stats.verifiedRecycledKg ?? 0} kg recycled`}
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Total Estimated Weight"
          value={`${stats.totalEstimatedWeightKg ?? 0} kg`}
          subtitle={`${stats.verifiedCollectedKg ?? 0} kg verified received`}
          icon={Scale}
          accent="blue"
        />
      </div>

      {/* Green Reward Points Strip */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-forest-700 text-white">
            <Award className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-forest-800">
              Green Reward Points
            </p>
            <p className="text-2xl font-extrabold text-slate-900">{stats.rewardPoints ?? 0} pts</p>
            <p className="text-xs text-slate-600">
              Points are awarded automatically once an approved recycler verifies and completes your collection.
            </p>
          </div>
        </div>
        <Link
          to="/user/history"
          className="rounded-xl border border-forest-700/30 bg-white px-4 py-2 text-xs font-semibold text-forest-700 hover:bg-emerald-50"
        >
          View Rewards &amp; History
        </Link>
      </div>

      {/* Recent Requests */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h3 className="text-base font-bold text-slate-900">Recent Collection Requests</h3>
          <Link to="/user/requests" className="text-xs font-semibold text-forest-700 hover:underline">
            View All
          </Link>
        </div>

        {recentRequests.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No collection requests yet"
              description="Submit your first e-waste pickup request to connect with an approved recycler."
              action={
                <Link
                  to="/user/submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-forest-700 px-4 py-2 text-sm font-semibold text-white hover:bg-forest-800"
                >
                  <PlusCircle className="h-4 w-4" />
                  Submit E-Waste
                </Link>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3">Request ID</th>
                  <th className="px-6 py-3">Items</th>
                  <th className="px-6 py-3">Recycler</th>
                  <th className="px-6 py-3">Pickup Date</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentRequests.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5 font-semibold text-slate-900">{req.request_code}</td>
                    <td className="max-w-xs truncate px-6 py-3.5 text-slate-600" title={req.items_summary}>
                      {req.items_summary || `${req.total_estimated_weight_kg} kg`}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">
                      {req.recycler_name || <span className="text-slate-400">Pending assignment</span>}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">
                      {req.scheduled_date
                        ? `${String(req.scheduled_date).slice(0, 10)} (${req.scheduled_slot})`
                        : String(req.preferred_pickup_date).slice(0, 10)}
                    </td>
                    <td className="px-6 py-3.5">
                      <StatusBadge status={req.status} />
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedRequestId(req.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <RequestDetailModal
        requestId={selectedRequestId}
        onClose={() => setSelectedRequestId(null)}
        onUpdated={fetchDashboard}
      />
    </div>
  );
}
