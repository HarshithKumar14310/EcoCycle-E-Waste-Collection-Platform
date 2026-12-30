import React, { useEffect, useState } from 'react';
import { Eye, Search, ShieldOff, UserCheck, X } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { TableSkeleton } from '../../components/Skeleton';
import ConfirmDialog from '../../components/ConfirmDialog';
import StatusBadge from '../../components/StatusBadge';

export default function UserManagementPage() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [profileModal, setProfileModal] = useState(null);
  const [toggleTarget, setToggleTarget] = useState(null);
  const [processing, setProcessing] = useState(false);
  const toast = useToast();

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/users', {
        params: { role: roleFilter, search, limit: 50 },
      });
      setUsers(data.users || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [roleFilter]);

  const openProfile = async (userId) => {
    try {
      const { data } = await api.get(`/admin/users/${userId}`);
      setProfileModal(data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleToggleConfirm = async () => {
    if (!toggleTarget) return;
    setProcessing(true);
    try {
      const nextActive = !Boolean(toggleTarget.is_active);
      const { data } = await api.patch(`/admin/users/${toggleTarget.id}/status`, {
        is_active: nextActive,
      });
      toast.success(data.message);
      setToggleTarget(null);
      fetchUsers();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">User Management</h2>
        <p className="text-sm text-slate-500">
          Search registered accounts, inspect user profiles, and activate or deactivate access.
        </p>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchUsers();
          }}
          className="flex flex-1 gap-2"
        >
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, city..."
              className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Search
          </button>
        </form>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium"
        >
          <option value="ALL">All Roles</option>
          <option value="USER">USER</option>
          <option value="RECYCLER">RECYCLER</option>
          <option value="ADMIN">ADMIN</option>
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">User</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Location</th>
                  <th className="px-5 py-3 text-right">Requests</th>
                  <th className="px-5 py-3">Account Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <div className="font-semibold text-slate-900">{u.full_name}</div>
                      <div className="text-xs text-slate-500">{u.email}</div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                        {u.role}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {u.city ? `${u.city} (${u.pincode || ''})` : '—'}
                    </td>
                    <td className="px-5 py-4 text-right text-slate-700">{u.request_count}</td>
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          u.is_active
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-red-50 text-red-700 border border-red-200'
                        }`}
                      >
                        {u.is_active ? 'ACTIVE' : 'DEACTIVATED'}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => openProfile(u.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Profile
                        </button>
                        {u.role !== 'ADMIN' && (
                          <button
                            type="button"
                            onClick={() => setToggleTarget(u)}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                              u.is_active
                                ? 'border-red-200 text-red-600 hover:bg-red-50'
                                : 'border-emerald-200 text-forest-700 hover:bg-emerald-50'
                            }`}
                          >
                            {u.is_active ? (
                              <>
                                <ShieldOff className="h-3.5 w-3.5" />
                                Deactivate
                              </>
                            ) : (
                              <>
                                <UserCheck className="h-3.5 w-3.5" />
                                Activate
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* User Profile Modal */}
      {profileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">{profileModal.user.full_name}</h3>
              <button
                type="button"
                onClick={() => setProfileModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-500">Email:</span>
                <p className="font-semibold text-slate-900">{profileModal.user.email}</p>
              </div>
              <div>
                <span className="text-slate-500">Phone:</span>
                <p className="font-semibold text-slate-900">{profileModal.user.phone || '—'}</p>
              </div>
              <div>
                <span className="text-slate-500">Location:</span>
                <p className="font-semibold text-slate-900">
                  {profileModal.user.address || '—'}, {profileModal.user.city || ''}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Reward Points:</span>
                <p className="font-semibold text-forest-700">{profileModal.user.reward_points} pts</p>
              </div>
            </div>
            <h4 className="mt-5 text-xs font-bold uppercase tracking-wider text-slate-500">
              Recent Requests ({profileModal.requests?.length || 0})
            </h4>
            <div className="mt-2 max-h-48 overflow-y-auto divide-y divide-slate-100">
              {profileModal.requests?.length === 0 ? (
                <p className="py-3 text-xs text-slate-400">No requests submitted.</p>
              ) : (
                profileModal.requests.map((r) => (
                  <div key={r.id} className="flex items-center justify-between py-2 text-xs">
                    <span className="font-semibold text-slate-800">{r.request_code}</span>
                    <span>{r.total_estimated_weight_kg} kg</span>
                    <StatusBadge status={r.status} />
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        title={toggleTarget?.is_active ? 'Deactivate User Account' : 'Activate User Account'}
        message={`Are you sure you want to ${
          toggleTarget?.is_active ? 'deactivate' : 'activate'
        } ${toggleTarget?.full_name} (${toggleTarget?.email})?`}
        confirmLabel={toggleTarget?.is_active ? 'Deactivate' : 'Activate'}
        variant={toggleTarget?.is_active ? 'danger' : 'primary'}
        loading={processing}
        onCancel={() => setToggleTarget(null)}
        onConfirm={handleToggleConfirm}
      />
    </div>
  );
}
