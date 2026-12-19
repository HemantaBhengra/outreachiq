import { PanelLeftClose, PanelLeftOpen, X, Zap } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { SIDEBAR_NAV_ITEMS } from './navItems';

interface SidebarProps {
  isOpen: boolean;
  isCollapsed: boolean;
  onClose: () => void;
  onToggleCollapse: () => void;
}

export function Sidebar({
  isOpen,
  isCollapsed,
  onClose,
  onToggleCollapse,
}: SidebarProps) {
  function renderNavContent(collapsed: boolean) {
    return (
      <div className="flex h-full flex-col bg-[#111827] text-slate-300">
        {/* Brand */}
        <div
          className={`flex h-14 items-center border-b border-white/10 ${
            collapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#635BFF] text-white">
              <Zap className="h-3.5 w-3.5" />
            </div>
            {!collapsed ? (
              <span className="truncate text-sm font-semibold tracking-tight text-white">
                OutreachIQ
              </span>
            ) : null}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation */}
        <nav
          className="flex-1 space-y-0.5 overflow-y-auto px-2.5 py-3"
          aria-label="Main"
        >
          {SIDEBAR_NAV_ITEMS.map(({ label, to, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              title={collapsed ? label : undefined}
              className={({ isActive }) =>
                `group relative flex items-center rounded-md py-2 text-[13px] font-medium transition-colors duration-150 ${
                  collapsed ? 'justify-center px-2' : 'gap-2.5 px-2.5'
                } ${
                  isActive
                    ? 'bg-white/10 text-white'
                    : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && !collapsed ? (
                    <span
                      className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r bg-[#635BFF]"
                      aria-hidden="true"
                    />
                  ) : null}
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive
                        ? 'text-white'
                        : 'text-slate-400 group-hover:text-slate-200'
                    }`}
                  />
                  {!collapsed ? (
                    <span className="truncate">{label}</span>
                  ) : null}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Desktop collapse toggle */}
        <div className="hidden border-t border-white/10 p-2.5 lg:block">
          <button
            type="button"
            onClick={onToggleCollapse}
            className={`flex w-full items-center rounded-md py-1.5 text-xs font-medium text-slate-400 transition-colors duration-150 hover:bg-white/5 hover:text-slate-200 ${
              collapsed ? 'justify-center px-2' : 'gap-2 px-2.5'
            }`}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4 shrink-0" />
            ) : (
              <>
                <PanelLeftClose className="h-4 w-4 shrink-0" />
                <span>Collapse</span>
              </>
            )}
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Desktop collapsible sidebar */}
      <aside
        className={`hidden lg:fixed lg:inset-y-0 lg:z-30 lg:flex lg:flex-col transition-all duration-150 ${
          isCollapsed ? 'lg:w-16' : 'lg:w-60'
        }`}
      >
        {renderNavContent(isCollapsed)}
      </aside>

      {/* Mobile slide-over drawer */}
      {isOpen ? (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-50 flex w-60 max-w-[80vw] flex-col">
            {renderNavContent(false)}
          </aside>
        </div>
      ) : null}
    </>
  );
}
