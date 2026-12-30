import React from 'react';
import { Outlet } from 'react-router-dom';
import {
  BarChart3,
  Building2,
  ClipboardList,
  FileSpreadsheet,
  FolderTree,
  LayoutDashboard,
  Settings,
  Users,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';

const ADMIN_NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'User Management', icon: Users },
  { to: '/admin/recyclers', label: 'Recycler Management', icon: Building2 },
  { to: '/admin/requests', label: 'Collection Requests', icon: ClipboardList },
  { to: '/admin/categories', label: 'E-Waste Categories', icon: FolderTree },
  { to: '/admin/records', label: 'Recycling Records', icon: FileSpreadsheet },
  { to: '/admin/analytics', label: 'Analytics & Reports', icon: BarChart3 },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export default function AdminDashboardWrapper() {
  return (
    <DashboardLayout navItems={ADMIN_NAV_ITEMS} portalTitle="Admin Portal">
      <Outlet />
    </DashboardLayout>
  );
}
