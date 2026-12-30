import React, { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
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
import { CheckCircle2, Info, Recycle, Scale, ShieldAlert } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatCard from '../../components/StatCard';
import { CardGridSkeleton } from '../../components/Skeleton';

const STREAM_COLORS = ['#15803D', '#10B981', '#F59E0B'];

export default function AdminAnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    api
      .get('/admin/analytics')
      .then((res) => setData(res.data))
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <CardGridSkeleton count={4} />;

  const summary = data?.summary || {};
  const monthlyTrends = data?.monthlyTrends || [];
  const categoryStats = data?.categoryStats || [];
  const recyclerPerformance = data?.recyclerPerformance || [];

  const streamData = [
    { name: 'Recycled (kg)', value: Number(summary.totalRecycledKg || 0) },
    { name: 'Reusable (kg)', value: Number(summary.totalReusableKg || 0) },
    { name: 'Safe Disposal (kg)', value: Number(summary.totalSafeDisposalKg || 0) },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Analytics &amp; Environmental Impact</h2>
        <p className="text-sm text-slate-500">
          Platform recovery trends, category volumes, and recycler performance computed from MySQL records.
        </p>
      </div>

      {/* Material Weight KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total E-Waste Collected"
          value={`${summary.totalCollectedKg ?? 0} kg`}
          subtitle={`${summary.totalProcessedBatches ?? 0} verified batches`}
          icon={Scale}
          accent="forest"
        />
        <StatCard
          title="Total Material Recycled"
          value={`${summary.totalRecycledKg ?? 0} kg`}
          subtitle={`${summary.recoveryRatePct ?? 0}% combined recovery rate`}
          icon={Recycle}
          accent="emerald"
        />
        <StatCard
          title="Reusable Material"
          value={`${summary.totalReusableKg ?? 0} kg`}
          subtitle="Refurbishment & component reuse"
          icon={CheckCircle2}
          accent="blue"
        />
        <StatCard
          title="Safe-Disposal Material"
          value={`${summary.totalSafeDisposalKg ?? 0} kg`}
          subtitle="Contained hazardous streams"
          icon={ShieldAlert}
          accent="amber"
        />
      </div>

      {/* Methodology Note (no invented CO2 numbers) */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-forest-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" />
        <span>
          <strong>Measurement Transparency:</strong> All impact metrics above represent exact
          recorded kilograms from verified <code className="font-semibold">recycling_records</code>{' '}
          entries. Recovery Rate is calculated as{' '}
          <code>(Recycled + Reusable) / Total Collected × 100%</code>.
        </span>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-900">Monthly Collection Trends (kg)</h3>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month_label" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="collected_kg"
                  name="Collected (kg)"
                  stroke="#15803D"
                  fill="#DCFCE7"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="recycled_kg"
                  name="Recycled (kg)"
                  stroke="#10B981"
                  fill="#D1FAE5"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-900">Material Disposition Split</h3>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={streamData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  label
                >
                  {streamData.map((_, i) => (
                    <Cell key={i} fill={STREAM_COLORS[i % STREAM_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-900">
            Category-Wise Collection Weight (Estimated kg)
          </h3>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryStats} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" tick={{ fontSize: 12 }} />
                <YAxis type="category" dataKey="category_name" width={140} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="estimated_weight_kg" name="Weight (kg)" fill="#15803D" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-900">
            Recycler Performance (Collected vs Recycled kg)
          </h3>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={recyclerPerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="organization_name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="total_collected_kg" name="Collected (kg)" fill="#15803D" radius={[4, 4, 0, 0]} />
                <Bar dataKey="total_recycled_kg" name="Recycled (kg)" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
