import React from 'react';
import { ShieldCheck } from 'lucide-react';
import ProfilePage from '../user/ProfilePage';

export default function AdminSettingsPage() {
  return (
    <div className="space-y-8">
      <div className="mx-auto max-w-2xl rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-forest-700">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Platform Governance &amp; Security</h3>
            <p className="text-xs text-slate-500">
              EcoCycle enforces role-based JWT verification, bcryptjs password hashing, and
              transaction-backed status transition audits.
            </p>
          </div>
        </div>
      </div>

      <ProfilePage />
    </div>
  );
}
