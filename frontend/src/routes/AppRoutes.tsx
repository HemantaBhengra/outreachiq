import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { PublicRoute } from './PublicRoute';

const Analytics = lazy(() => import('../pages/Analytics').then((module) => ({ default: module.Analytics })));
const Campaigns = lazy(() => import('../pages/Campaigns').then((module) => ({ default: module.Campaigns })));
const Dashboard = lazy(() => import('../pages/Dashboard').then((module) => ({ default: module.Dashboard })));
const DeadLetterQueue = lazy(() => import('../pages/DeadLetterQueue').then((module) => ({ default: module.DeadLetterQueue })));
const EmailJobs = lazy(() => import('../pages/EmailJobs').then((module) => ({ default: module.EmailJobs })));
const Leads = lazy(() => import('../pages/Leads').then((module) => ({ default: module.Leads })));
const Login = lazy(() => import('../pages/Login').then((module) => ({ default: module.Login })));
const Register = lazy(() => import('../pages/Register').then((module) => ({ default: module.Register })));
const RetryManagement = lazy(() => import('../pages/RetryManagement').then((module) => ({ default: module.RetryManagement })));
const Settings = lazy(() => import('../pages/Settings').then((module) => ({ default: module.Settings })));

export function AppRoutes() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-[#64748B]">Loading OutreachIQ…</div>}>
      <Routes>
        <Route element={<PublicRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/campaigns" element={<Campaigns />} />
            <Route path="/leads" element={<Leads />} />
            <Route path="/email-jobs" element={<EmailJobs />} />
            <Route path="/retry-management" element={<RetryManagement />} />
            <Route path="/dead-letter-queue" element={<DeadLetterQueue />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Suspense>
  );
}
