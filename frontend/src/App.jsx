import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

import UserDashboardWrapper from './pages/user/UserDashboardWrapper';
import UserOverview from './pages/user/UserOverview';
import SubmitEwastePage from './pages/user/SubmitEwastePage';
import MyRequestsPage from './pages/user/MyRequestsPage';
import FindRecyclersPage from './pages/user/FindRecyclersPage';
import CollectionHistoryPage from './pages/user/CollectionHistoryPage';
import ProfilePage from './pages/user/ProfilePage';

import RecyclerDashboardWrapper from './pages/recycler/RecyclerDashboardWrapper';
import RecyclerOverview from './pages/recycler/RecyclerOverview';
import RecyclerRequestsPage from './pages/recycler/RecyclerRequestsPage';
import PickupSchedulePage from './pages/recycler/PickupSchedulePage';
import CollectionRecordsPage from './pages/recycler/CollectionRecordsPage';
import RecyclingReportsPage from './pages/recycler/RecyclingReportsPage';
import RecyclerProfilePage from './pages/recycler/RecyclerProfilePage';

import AdminDashboardWrapper from './pages/admin/AdminDashboardWrapper';
import AdminOverview from './pages/admin/AdminOverview';
import UserManagementPage from './pages/admin/UserManagementPage';
import RecyclerManagementPage from './pages/admin/RecyclerManagementPage';
import AdminRequestsPage from './pages/admin/AdminRequestsPage';
import CategoryManagementPage from './pages/admin/CategoryManagementPage';
import AdminRecordsPage from './pages/admin/AdminRecordsPage';
import AdminAnalyticsPage from './pages/admin/AdminAnalyticsPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';
import AiAgentWidget from './components/AiAgentWidget';

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/login/user" element={<LoginPage portalRole="USER" />} />
            <Route path="/login/recycler" element={<LoginPage portalRole="RECYCLER" />} />
            <Route path="/login/admin" element={<LoginPage portalRole="ADMIN" />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* User Dashboard */}
            <Route
              path="/user"
              element={
                <ProtectedRoute allowedRoles={['USER']}>
                  <UserDashboardWrapper />
                </ProtectedRoute>
              }
            >
              <Route index element={<UserOverview />} />
              <Route path="submit" element={<SubmitEwastePage />} />
              <Route path="requests" element={<MyRequestsPage />} />
              <Route path="recyclers" element={<FindRecyclersPage />} />
              <Route path="history" element={<CollectionHistoryPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>

            {/* Recycler Dashboard */}
            <Route
              path="/recycler"
              element={
                <ProtectedRoute allowedRoles={['RECYCLER']}>
                  <RecyclerDashboardWrapper />
                </ProtectedRoute>
              }
            >
              <Route index element={<RecyclerOverview />} />
              <Route path="incoming" element={<RecyclerRequestsPage mode="incoming" />} />
              <Route path="assigned" element={<RecyclerRequestsPage mode="all" />} />
              <Route path="pickups" element={<PickupSchedulePage />} />
              <Route path="records" element={<CollectionRecordsPage />} />
              <Route path="reports" element={<RecyclingReportsPage />} />
              <Route path="profile" element={<RecyclerProfilePage />} />
            </Route>

            {/* Admin Dashboard */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminDashboardWrapper />
                </ProtectedRoute>
              }
            >
              <Route index element={<AdminOverview />} />
              <Route path="users" element={<UserManagementPage />} />
              <Route path="recyclers" element={<RecyclerManagementPage />} />
              <Route path="requests" element={<AdminRequestsPage />} />
              <Route path="categories" element={<CategoryManagementPage />} />
              <Route path="records" element={<AdminRecordsPage />} />
              <Route path="analytics" element={<AdminAnalyticsPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <AiAgentWidget />
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
