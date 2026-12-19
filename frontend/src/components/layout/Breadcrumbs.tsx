import { ChevronRight, Home } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

const ROUTE_LABELS: Record<string, string> = {
  dashboard: 'Dashboard',
  campaigns: 'Campaigns',
  leads: 'Leads',
  'email-jobs': 'Email Jobs',
  'retry-management': 'Retry Management',
  'dead-letter-queue': 'Dead Letter Queue',
  analytics: 'Analytics',
  settings: 'Settings',
};

export function Breadcrumbs() {
  const { pathname } = useLocation();
  const segments = pathname.split('/').filter(Boolean);

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm">
      <Link
        to="/dashboard"
        className="flex items-center text-slate-400 transition-colors hover:text-slate-700"
        aria-label="Home"
      >
        <Home className="h-4 w-4" />
      </Link>

      {segments.map((segment, index) => {
        const href = `/${segments.slice(0, index + 1).join('/')}`;
        const isLast = index === segments.length - 1;
        const label =
          ROUTE_LABELS[segment] ??
          segment.charAt(0).toUpperCase() + segment.slice(1);

        return (
          <div key={href} className="flex items-center gap-1.5">
            <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
            {isLast ? (
              <span className="font-medium text-slate-800">{label}</span>
            ) : (
              <Link
                to={href}
                className="text-slate-500 transition-colors hover:text-slate-800"
              >
                {label}
              </Link>
            )}
          </div>
        );
      })}
    </nav>
  );
}
