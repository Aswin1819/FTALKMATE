import { lazy } from 'react';
import { Route, Navigate } from 'react-router-dom';
const AdminLogin = lazy(() => import('../pages/admin/AdminLogin'));
import AdminLayout from '../components/admin/AdminLayout';
const AdminDashboard = lazy(() => import('../pages/admin/Dashboard'));
const UserManagement = lazy(() => import('../pages/admin/UserManagement'));
import AdminProtectedRoute from '../components/routes/AdminProtectedRoute';
import AdminPublicRoute from '../components/routes/AdminPublicRoute';
const TaxonomyManagement = lazy(() => import('../pages/admin/TaxonomyManagement'));
const RoomManagement = lazy(() => import('../pages/admin/RoomManagement'));
const ModerationReports = lazy(() => import('../pages/admin/ModerationReports'));
const SubscriptionManagement = lazy(() => import('../pages/admin/SubscriptionManagement'));

const adminRoutes = [
  // Admin Login Route - Only accessible when admin not logged in
  <Route 
    path="/admin/login" 
    element={
      <AdminPublicRoute>
        <AdminLogin />
      </AdminPublicRoute>
    } 
    key="admin-login"
  />,
  // Protected Admin Routes - Only accessible when admin logged in
  <Route 
    path="/admin" 
    element={
      <AdminProtectedRoute>
        <AdminLayout />
      </AdminProtectedRoute>
    }
    key="admin-root"
  >
    <Route index element={<Navigate to="/admin/dashboard" replace />} />
    <Route path="dashboard" element={<AdminDashboard />} />
    <Route path="users" element={<UserManagement />} />
    <Route path="taxonomy" element={<TaxonomyManagement/>}/>
    <Route path="rooms" element={<RoomManagement/>}/>
    <Route path='moderation' element={<ModerationReports/>}/>
    <Route path='subscriptions' element={<SubscriptionManagement/>}/>
    {/* Add more admin routes here */}
  </Route>,
];

export default adminRoutes;