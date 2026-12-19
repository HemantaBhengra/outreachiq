import { ChevronDown, LogOut, Settings, User as UserIcon } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { getInitials } from '../../utils/formatters';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { Dropdown } from '../common/Dropdown';

export function UserMenu() {
  const { user, logout, isLoading } = useAuth();
  const navigate = useNavigate();
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);

  async function handleConfirmLogout() {
    await logout();
    setConfirmLogoutOpen(false);
    navigate('/login', { replace: true });
  }

  const displayName = user?.name || 'Alex Morgan';
  const displayEmail = user?.email || 'alex@outreachiq.io';

  return (
    <>
      <Dropdown
        widthClass="w-56"
        trigger={({ isOpen, toggle }) => (
          <button
            type="button"
            onClick={toggle}
            className="flex items-center gap-2 rounded-lg px-2 py-1 text-left transition-colors duration-150 hover:bg-[#F1F5F9]"
            aria-expanded={isOpen}
            aria-haspopup="menu"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#111827] text-[11px] font-semibold text-white">
              {getInitials(displayName)}
            </div>
            <span className="hidden text-xs font-medium text-[#111827] sm:inline">
              {displayName}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-[#64748B]" />
          </button>
        )}
      >
        {(close) => (
          <>
            <div className="border-b border-[#E5E7EB] px-3.5 py-2.5">
              <p className="text-xs font-semibold text-[#111827]">
                {displayName}
              </p>
              <p className="truncate text-[11px] text-[#64748B]">
                {displayEmail}
              </p>
            </div>

            <div className="py-1">
              <Link
                to="/settings"
                onClick={close}
                role="menuitem"
                className="flex items-center gap-2 px-3.5 py-1.5 text-xs text-[#111827] transition-colors hover:bg-[#F8FAFC]"
              >
                <UserIcon className="h-3.5 w-3.5 text-[#64748B]" />
                Profile &amp; Account
              </Link>
              <Link
                to="/settings"
                onClick={close}
                role="menuitem"
                className="flex items-center gap-2 px-3.5 py-1.5 text-xs text-[#111827] transition-colors hover:bg-[#F8FAFC]"
              >
                <Settings className="h-3.5 w-3.5 text-[#64748B]" />
                Workspace Settings
              </Link>
            </div>

            <div className="border-t border-[#E5E7EB] pt-1">
              <button
                type="button"
                onClick={() => {
                  close();
                  setConfirmLogoutOpen(true);
                }}
                role="menuitem"
                className="flex w-full items-center gap-2 px-3.5 py-1.5 text-left text-xs font-medium text-[#DC2626] transition-colors hover:bg-red-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          </>
        )}
      </Dropdown>

      <ConfirmDialog
        isOpen={confirmLogoutOpen}
        onClose={() => setConfirmLogoutOpen(false)}
        onConfirm={handleConfirmLogout}
        title="Sign out of OutreachIQ?"
        message="You will be returned to the sign-in screen and your current preview session will end."
        confirmLabel="Sign out"
        variant="danger"
        isLoading={isLoading}
      />
    </>
  );
}
