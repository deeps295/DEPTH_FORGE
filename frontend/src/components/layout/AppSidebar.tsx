import React from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Boxes,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  History,
  Home,
  LifeBuoy,
  LogOut,
  Settings,
  Sparkles,
} from "lucide-react";
import { DepthForgeLogo } from "../brand/DepthForgeLogo";
import { APP_MAIN_NAV_LINKS, APP_OTHER_NAV_LINKS } from "../../config/navigation";
import { useAuth } from "../../context/AuthContext";

const ICON_MAP = {
  Home,
  Sparkles,
  FolderKanban,
  Boxes,
  History,
  Settings,
  LifeBuoy,
} as const;

interface AppSidebarProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onNavigate?: () => void;
}

export const AppSidebar: React.FC<AppSidebarProps> = ({
  collapsed = false,
  onToggleCollapse,
  onNavigate,
}) => {
  const { user, logout, isSupabaseReady } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const renderGroup = (
    heading: string,
    links: readonly { label: string; to: string; icon: keyof typeof ICON_MAP }[]
  ) => (
    <div className="space-y-1">
      {!collapsed && (
        <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-ink/45 dark:text-pearl/45">
          {heading}
        </p>
      )}
      {links.map((item) => {
        const Icon = ICON_MAP[item.icon];
        const isActive =
          item.to === "/app"
            ? location.pathname === "/app"
            : location.pathname.startsWith(item.to);

        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/app"}
            onClick={onNavigate}
            title={collapsed ? item.label : undefined}
            className={`relative flex items-center gap-3 px-3 py-2.5 rounded-2xl text-sm font-medium transition-colors ${
              collapsed ? "justify-center" : ""
            } ${
              isActive
                ? "text-pearl"
                : "text-ink/75 dark:text-pearl/75 hover:bg-pearl-200/80 dark:hover:bg-ink-800/80 hover:text-ink dark:hover:text-pearl"
            }`}
          >
            {isActive && (
              <motion.span
                layoutId="app-sidebar-active"
                transition={{ type: "spring", stiffness: 360, damping: 28 }}
                className="absolute inset-0 rounded-2xl bg-coral shadow-coral -z-10"
              />
            )}
            <Icon className="w-4 h-4 shrink-0" />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </NavLink>
        );
      })}
    </div>
  );

  return (
    <aside className="flex flex-col h-full justify-between p-3.5 glass-panel rounded-[24px] transition-all duration-300">
      <div>
        <div className="px-1.5 py-1.5 flex items-center justify-between gap-2">
          <NavLink to="/" onClick={onNavigate} className="overflow-hidden">
            {collapsed ? (
              <div className="w-8 h-8 rounded-xl bg-ink text-pearl flex items-center justify-center font-extrabold text-xs">
                DF
              </div>
            ) : (
              <DepthForgeLogo size="sm" />
            )}
          </NavLink>

          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="p-1.5 rounded-full border border-ink/10 dark:border-pearl/15 text-ink/70 dark:text-pearl/70 hover:border-coral hover:text-coral transition-colors"
            >
              {collapsed ? (
                <ChevronRight className="w-3.5 h-3.5" />
              ) : (
                <ChevronLeft className="w-3.5 h-3.5" />
              )}
            </button>
          )}
        </div>

        <nav className="mt-6 space-y-5" aria-label="Workspace Navigation">
          {renderGroup("Main navigation", APP_MAIN_NAV_LINKS)}
          {renderGroup("Other", APP_OTHER_NAV_LINKS)}
        </nav>
      </div>

      {/* Bottom User & Account Section */}
      <div className="pt-4 mt-4 border-t border-ink/10 dark:border-pearl/10 space-y-3">
        <NavLink
          to="/app/settings"
          onClick={onNavigate}
          className={`flex items-center gap-3 px-1.5 py-1 rounded-2xl hover:bg-pearl-200/60 dark:hover:bg-ink-800/60 transition-colors ${
            collapsed ? "justify-center" : ""
          }`}
        >
          {user?.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.fullName}
              className="w-9 h-9 rounded-full object-cover border border-ink/10 shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-ink text-pearl dark:bg-pearl dark:text-ink flex items-center justify-center text-xs font-bold shrink-0">
              {(user?.fullName || "D").slice(0, 2).toUpperCase()}
            </div>
          )}
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-xs font-semibold text-ink dark:text-pearl truncate">
                {user?.fullName}
              </p>
              <p className="text-[11px] text-ink/60 dark:text-pearl/60 truncate">
                {user?.email}
              </p>
              <p className="text-[10px] font-semibold text-coral">
                {isSupabaseReady ? "Cloud Account" : "Preview Account"}
              </p>
            </div>
          )}
        </NavLink>

        <button
          type="button"
          onClick={handleLogout}
          title={collapsed ? "Logout" : undefined}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-full text-xs font-semibold border border-ink/12 dark:border-pearl/15 text-ink/80 dark:text-pearl/80 hover:border-coral hover:text-coral transition-colors"
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
};
