import React, { useEffect, useState } from 'react';
import { FileSpreadsheet } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { TableSkeleton } from '../../components/Skeleton';
import EmptyState from '../../components/EmptyState';

export default function AdminRecordsPage() {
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

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Platform Recycling Records</h2>
        <p className="text-sm text-slate-500">
          Audit log of all verified weights received, reused, recycled, and safely disposed.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : records.length === 0 ? (
        <EmptyState
          icon={FileSpreadsheet}
          title="No recycling records yet"
          description="Completed recycling batches will appear here."
        />
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Request</th>
                  <th className="px-5 py-3">Citizen</th>
                  <th className="px-5 py-3">Recycler</th>
                  <th className="px-5 py-3">Processed</th>
                  <th className="px-5 py-3 text-right">Received</th>
                  <th className="px-5 py-3 text-right">Reusable</th>
                  <th className="px-5 py-3 text-right">Recycled</th>
                  <th className="px-5 py-3 text-right">Safe Disposal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4 font-semibold text-slate-900">{rec.request_code}</td>
                    <td className="px-5 py-4 text-slate-700">{rec.user_name}</td>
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
                    <td className="px-5 py-4 text-right font-medium text-forest-700">
                      {rec.recycled_weight_kg} kg
                    </td>
                    <td className="px-5 py-4 text-right text-amber-700">
                      {rec.safe_disposal_weight_kg} kg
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
