import { Bell, Menu, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { Dropdown } from '../common/Dropdown';
import { Breadcrumbs } from './Breadcrumbs';
import { SIDEBAR_NAV_ITEMS } from './navItems';
import { UserMenu } from './UserMenu';

const MOCK_NOTIFICATIONS = [
  {
    id: 'notif-1',
    title: '2 jobs moved to Dead Letter Queue',
    detail: 'bull:email:8492 and bull:email:8477 exhausted 3 of 3 attempts',
    time: '12m ago',
    to: '/dead-letter-queue',
    tone: 'error' as const,
  },
  {
    id: 'notif-2',
    title: 'Product Launch V2 Early Access completed',
    detail: '2,388 of 2,400 emails delivered (99.5%)',
    time: '1d ago',
    to: '/campaigns',
    tone: 'success' as const,
  },
];

interface TopBarProps {
  onOpenMobileMenu: () => void;
}

export function TopBar({ onOpenMobileMenu }: TopBarProps) {
  const navigate = useNavigate();
  const { isMockSession } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const matchingRoutes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SIDEBAR_NAV_ITEMS.slice(0, 5);
    return SIDEBAR_NAV_ITEMS.filter((item) =>
      item.label.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  return (
    <header className="sticky top-0 z-20 flex h-13 items-center justify-between gap-4 border-b border-[#E5E7EB] bg-white px-4 sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="rounded-md p-1.5 text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#111827] lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        <Breadcrumbs />
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {/* Quick Search */}
        <div className="relative hidden md:block">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => {
              setTimeout(() => setSearchFocused(false), 150);
            }}
            placeholder="Jump to page..."
            aria-label="Jump to page"
            className="h-8 w-44 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] pr-2.5 pl-8 text-xs text-[#111827] placeholder:text-[#64748B] transition-all duration-150 focus:w-56 focus:border-[#635BFF] focus:bg-white focus:ring-2 focus:ring-[#635BFF]/15 focus:outline-none"
          />

          {searchFocused && matchingRoutes.length > 0 ? (
            <div className="absolute right-0 z-50 mt-1.5 w-56 rounded-lg border border-[#E5E7EB] bg-white py-1 shadow-sm">
              {matchingRoutes.map(({ label, to, icon: Icon }) => (
                <button
                  key={to}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    navigate(to);
                    setSearchQuery('');
                    setSearchFocused(false);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs text-[#111827] hover:bg-[#F8FAFC]"
                >
                  <Icon className="h-3.5 w-3.5 text-[#64748B]" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Environment / Data Mode Indicator */}
        <span className="hidden items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#64748B] sm:inline-flex">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isMockSession ? 'bg-[#D97706]' : 'bg-[#16A34A]'
            }`}
          />
          {isMockSession ? 'Mock data' : 'Live API'}
        </span>

        {/* Notifications */}
        <Dropdown
          widthClass="w-72"
          trigger={({ isOpen, toggle }) => (
            <button
              type="button"
              onClick={toggle}
              className="relative flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#111827]"
              aria-label="Notifications"
              aria-expanded={isOpen}
            >
              <Bell className="h-4 w-4" />
              <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
            </button>
          )}
        >
          {(close) => (
            <>
              <div className="flex items-center justify-between border-b border-[#E5E7EB] px-3.5 py-2">
                <span className="text-xs font-medium text-[#111827]">
                  Queue alerts
                </span>
                <span className="text-[11px] text-[#64748B]">Mock</span>
              </div>
              <div className="divide-y divide-[#E5E7EB]">
                {MOCK_NOTIFICATIONS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      close();
                      navigate(item.to);
                    }}
                    className="flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left transition-colors hover:bg-[#F8FAFC]"
                  >
                    <span
                      className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                        item.tone === 'error'
                          ? 'bg-[#DC2626]'
                          : 'bg-[#16A34A]'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-[#111827]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#64748B]">
                        {item.detail}
                      </p>
                      <p className="mt-1 text-[10px] text-[#64748B]">
                        {item.time}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
        </Dropdown>

        <UserMenu />
      </div>
    </header>
  );
}
