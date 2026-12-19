import {
  AlertOctagon,
  BarChart3,
  LayoutDashboard,
  MailCheck,
  RefreshCw,
  Send,
  Settings,
  Users,
} from 'lucide-react';

export const SIDEBAR_NAV_ITEMS = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'Campaigns', to: '/campaigns', icon: Send },
  { label: 'Leads', to: '/leads', icon: Users },
  { label: 'Email Jobs', to: '/email-jobs', icon: MailCheck },
  { label: 'Retry Management', to: '/retry-management', icon: RefreshCw },
  { label: 'Dead Letter Queue', to: '/dead-letter-queue', icon: AlertOctagon },
  { label: 'Analytics', to: '/analytics', icon: BarChart3 },
  { label: 'Settings', to: '/settings', icon: Settings },
] as const;
