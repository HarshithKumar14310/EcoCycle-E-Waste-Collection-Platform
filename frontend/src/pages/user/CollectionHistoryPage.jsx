import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Leaf, Recycle } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { TableSkeleton } from '../../components/Skeleton';
import EmptyState from '../../components/EmptyState';

export default function CollectionHistoryPage() {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    api
      .get('/recycling/records', { params: { limit: 50 } })
      .then(({ data }) => setRecords(data.records || []))
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const totalReceived = records.reduce((s, r) => s + Number(r.received_weight_kg || 0), 0);
  const totalRecycled = records.reduce((s, r) => s + Number(r.recycled_weight_kg || 0), 0);
  const totalReusable = records.reduce((s, r) => s + Number(r.reusable_weight_kg || 0), 0);

  const achievements = [
    {
      name: 'First Drop',
      unlocked: records.length >= 1,
      desc: 'Completed at least 1 verified e-waste collection',
    },
    {
      name: 'Green Champion',
      unlocked: totalReceived >= 10,
      desc: 'Recycled 10+ kg of verified electronic waste',
    },
    {
      name: 'Circular Pioneer',
      unlocked: (user?.reward_points || 0) >= 200,
      desc: 'Earned 200+ Green Reward Points',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Collection History &amp; Green Rewards</h2>
        <p className="text-sm text-slate-500">
          Verified recycling outcomes and reward points earned from completed collections.
        </p>
      </div>

      {/* Summary & Achievements */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-emerald-200 bg-forest-950 p-6 text-white">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
              Reward Balance
            </span>
            <Award className="h-6 w-6 text-emerald-400" />
          </div>
          <p className="mt-3 text-3xl font-extrabold">{user?.reward_points ?? 0} pts</p>
          <p className="mt-2 text-xs text-emerald-100/80">
            Verified across {records.length} completed batch(es): {totalReceived.toFixed(2)} kg collected,{' '}
            {totalRecycled.toFixed(2)} kg recycled, {totalReusable.toFixed(2)} kg reused.
          </p>
        </div>

        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900">Eco Achievements</h3>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {achievements.map((a) => (
              <div
                key={a.name}
                className={`rounded-xl border p-3.5 ${
                  a.unlocked
                    ? 'border-emerald-200 bg-emerald-50/70'
                    : 'border-slate-200 bg-slate-50 opacity-60'
                }`}
              >
                <div className="flex items-center gap-2">
                  {a.unlocked ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Leaf className="h-4 w-4 text-slate-400" />
                  )}
                  <span className="text-xs font-bold text-slate-900">{a.name}</span>
                </div>
                <p className="mt-1 text-[11px] text-slate-600">{a.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : records.length === 0 ? (
        <EmptyState
          icon={Recycle}
          title="No completed collections yet"
          description="Once an approved recycler collects and processes your e-waste, verified material records appear here."
        />
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Request</th>
                  <th className="px-5 py-3">Recycler</th>
                  <th className="px-5 py-3">Processed On</th>
                  <th className="px-5 py-3 text-right">Received</th>
                  <th className="px-5 py-3 text-right">Reusable</th>
                  <th className="px-5 py-3 text-right">Recycled</th>
                  <th className="px-5 py-3 text-right">Safe Disposal</th>
                  <th className="px-5 py-3 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4 font-semibold text-slate-900">{rec.request_code}</td>
                    <td className="px-5 py-4 text-slate-700">{rec.recycler_name}</td>
                    <td className="px-5 py-4 text-slate-600">
                      {new Date(rec.processed_at).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-4 text-right font-semibold text-slate-900">
                      {rec.received_weight_kg} kg
                    </td>
                    <td className="px-5 py-4 text-right text-emerald-700">
                      {rec.reusable_weight_kg} kg
                    </td>
                    <td className="px-5 py-4 text-right text-forest-700 font-medium">
                      {rec.recycled_weight_kg} kg
                    </td>
                    <td className="px-5 py-4 text-right text-amber-700">
                      {rec.safe_disposal_weight_kg} kg
                    </td>
                    <td className="px-5 py-4 text-right">
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-forest-800">
                        +{rec.points_awarded || 0}
                      </span>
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
