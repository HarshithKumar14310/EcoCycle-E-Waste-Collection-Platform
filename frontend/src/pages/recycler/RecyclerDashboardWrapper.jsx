import React from 'react';
import { Outlet } from 'react-router-dom';
import {
  BarChart3,
  Building2,
  CalendarClock,
  ClipboardCheck,
  FileSpreadsheet,
  Inbox,
  LayoutDashboard,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';

const RECYCLER_NAV_ITEMS = [
  { to: '/recycler', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/recycler/incoming', label: 'Incoming Requests', icon: Inbox },
  { to: '/recycler/assigned', label: 'Assigned Requests', icon: ClipboardCheck },
  { to: '/recycler/pickups', label: 'Pickup Schedule', icon: CalendarClock },
  { to: '/recycler/records', label: 'Collection Records', icon: FileSpreadsheet },
  { to: '/recycler/reports', label: 'Recycling Reports', icon: BarChart3 },
  { to: '/recycler/profile', label: 'Organization Profile', icon: Building2 },
];

export default function RecyclerDashboardWrapper() {
  return (
    <DashboardLayout navItems={RECYCLER_NAV_ITEMS} portalTitle="Recycler Portal">
      <Outlet />
    </DashboardLayout>
  );
}
