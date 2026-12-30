import React from 'react';
import { Outlet } from 'react-router-dom';
import {
  ClipboardList,
  History,
  LayoutDashboard,
  MapPin,
  PlusCircle,
  UserCircle,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';

const USER_NAV_ITEMS = [
  { to: '/user', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/user/submit', label: 'Submit E-Waste', icon: PlusCircle },
  { to: '/user/requests', label: 'My Requests', icon: ClipboardList },
  { to: '/user/recyclers', label: 'Find Recyclers', icon: MapPin },
  { to: '/user/history', label: 'Collection History', icon: History },
  { to: '/user/profile', label: 'Profile', icon: UserCircle },
];

export default function UserDashboardWrapper() {
  return (
    <DashboardLayout navItems={USER_NAV_ITEMS} portalTitle="User Portal">
      <Outlet />
    </DashboardLayout>
  );
}
