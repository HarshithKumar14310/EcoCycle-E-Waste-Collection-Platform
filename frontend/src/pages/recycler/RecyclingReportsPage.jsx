import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { CardGridSkeleton } from '../../components/Skeleton';
import StatCard from '../../components/StatCard';
import { AlertTriangle, CheckCircle2, Recycle, Scale, ShieldAlert } from 'lucide-react';

const PIE_COLORS = ['#15803D', '#10B981', '#F59E0B'];

export default function RecyclingReportsPage() {
  const { recyclerProfile } = useAuth();
  const isApproved = recyclerProfile?.approval_status === 'APPROVED';
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    if (!isApproved) {
      setLoading(false);
      return;
    }
    api
      .get('/recycler/analytics')
      .then((res) => setData(res.data))
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [isApproved]);

  if (!isApproved) {
    return (
      <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6 text-amber-900">
        <div className="flex items-center gap-2 font-bold">
          <AlertTriangle className="h-5 w-5 text-amber-600" />
          Reports Available After Approval
        </div>
        <p className="mt-2 text-sm">
          Analytics and material recovery reports unlock once an administrator approves your organization.
        </p>
      </div>
    );
  }

  if (loading) return <CardGridSkeleton count={4} />;

  const summary = data?.summary || {};
  const monthly = data?.monthlyTrends || [];
  const pieData = [
    { name: 'Recycled (kg)', value: Number(summary.total_recycled_kg || 0) },
    { name: 'Reusable (kg)', value: Number(summary.total_reusable_kg || 0) },
    { name: 'Safe Disposal (kg)', value: Number(summary.total_safe_disposal_kg || 0) },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Recycling Reports &amp; Recovery Metrics</h2>
        <p className="text-sm text-slate-500">
          Calculated directly from verified collection records logged by your facility.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Received"
          value={`${Number(summary.total_received_kg || 0)} kg`}
          icon={Scale}
          accent="forest"
        />
        <StatCard
          title="Recycled Weight"
          value={`${Number(summary.total_recycled_kg || 0)} kg`}
          icon={Recycle}
          accent="emerald"
        />
        <StatCard
          title="Reusable Weight"
          value={`${Number(summary.total_reusable_kg || 0)} kg`}
          icon={CheckCircle2}
          accent="blue"
        />
        <StatCard
          title="Safe Disposal"
          value={`${Number(summary.total_safe_disposal_kg || 0)} kg`}
          icon={ShieldAlert}
          accent="amber"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-900">Monthly Material Processing (kg)</h3>
          <div className="mt-4 h-72">
            {monthly.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                No processed batches yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthly}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month_label" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="recycled_kg" name="Recycled (kg)" fill="#15803D" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="reusable_kg" name="Reusable (kg)" fill="#10B981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="safe_disposal_kg" name="Safe Disposal (kg)" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-900">Material Stream Breakdown</h3>
          <div className="mt-4 h-72">
            {pieData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                No breakdown data available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={95}
                    label
                  >
                    {pieData.map((_, index) => (
                      <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
