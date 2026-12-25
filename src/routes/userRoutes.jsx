import { lazy } from 'react';
import { Route } from 'react-router-dom';
import ProtectedRoute from '@/components/routes/ProtectedRoute';
import PublicRoute from '@/components/routes/PublicRoute';

// Route-level code splitting: each page downloads only when visited.
const Index = lazy(() => import('@/pages/user/Index'));
const Auth = lazy(() => import('@/pages/user/Auth'));
const OTPVerification = lazy(() => import('@/pages/user/OTPVerification'));
const ResetPassword = lazy(() => import('@/pages/user/ResetPassword'));
const Subscription = lazy(() => import('@/pages/user/Subscription'));
const Dashboard = lazy(() => import('@/pages/user/dashboard/Dashboard'));
const DashboardHome = lazy(() => import('@/pages/user/dashboard/DashboardHome'));
const DashboardExplore = lazy(() => import('@/pages/user/dashboard/DashboardExplore'));
const UserProfile = lazy(() => import('@/pages/user/dashboard/UserProfile'));
const Settings = lazy(() => import('@/pages/user/dashboard/Settings'));
const Chat = lazy(() => import('@/pages/user/dashboard/Chat'));
const LiveRoom = lazy(() => import('@/pages/room/LiveRoom'));
const PageNotFound = lazy(() => import('@/pages/error/PageNotFound'));

const userRoutes = [
  <Route path="/" element={<Index />} key="home" />,
  <Route path="/auth" element={<PublicRoute><Auth /></PublicRoute>} key="auth" />,
  <Route path="/otp-verification" element={<PublicRoute><OTPVerification /></PublicRoute>} key="otp" />,
  <Route path="/reset-password" element={<PublicRoute><ResetPassword /></PublicRoute>} key="reset-password" />,
  <Route path="/subscription" element={<ProtectedRoute><Subscription /></ProtectedRoute>} key="subscription" />,
  <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} key="dashboard">
    <Route index element={<DashboardHome />} />
    <Route path="profile" element={<UserProfile />} />
    <Route path="settings" element={<Settings />} />
    <Route path="explore" element={<DashboardExplore />} />
    <Route path="chat" element={<Chat />} />
  </Route>,
  <Route path="/room/:roomId" element={<ProtectedRoute><LiveRoom /></ProtectedRoute>} key="room" />,
  <Route path="*" element={<PageNotFound />} key="not-found" />,
];

export default userRoutes;
