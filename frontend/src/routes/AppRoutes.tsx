import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { Analytics } from '../pages/Analytics';
import { Campaigns } from '../pages/Campaigns';
import { Dashboard } from '../pages/Dashboard';
import { DeadLetterQueue } from '../pages/DeadLetterQueue';
import { EmailJobs } from '../pages/EmailJobs';
import { Leads } from '../pages/Leads';
import { Login } from '../pages/Login';
import { Register } from '../pages/Register';
import { RetryManagement } from '../pages/RetryManagement';
import { Settings } from '../pages/Settings';
import { ProtectedRoute } from './ProtectedRoute';
import { PublicRoute } from './PublicRoute';

export function AppRoutes() {
  return (
    <Routes>
      {/* Public auth routes */}
      <Route element={<PublicRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>

      {/* Protected application routes */}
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

      {/* Default fallback */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
