import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Bell,
  ChevronRight,
  LifeBuoy,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Sun,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { fetchHistory } from "../../lib/api";
import type { HistoryItem } from "../../types";

const ROUTE_TITLES: Record<string, string> = {
  "/app": "Home",
  "/app/studio": "AI Studio",
  "/app/projects": "My Projects",
  "/app/gallery": "3D Gallery",
  "/app/history": "History",
  "/app/settings": "Settings",
  "/app/help": "Help & Support",
};

export const AppTopbar: React.FC<{ onOpenMobileDrawer: () => void }> = ({
  onOpenMobileDrawer,
}) => {
  const { user, logout } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [recentRuns, setRecentRuns] = useState<HistoryItem[]>([]);

  useEffect(() => {
    fetchHistory(user?.id)
      .then((items) => setRecentRuns(items.slice(0, 4)))
      .catch(() => setRecentRuns([]));
  }, [user?.id, location.pathname]);

  const currentLabel = location.pathname.startsWith("/app/projects/")
    ? "Project Details"
    : ROUTE_TITLES[location.pathname] || "Workspace";

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/app/projects?q=${encodeURIComponent(q)}` : "/app/projects");
  };

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
    navigate("/login");
  };

  return (
    <header className="glass-panel rounded-[22px] px-4 py-3 flex flex-wrap items-center justify-between gap-3 sticky top-4 z-30">
      {/* Left: Mobile Drawer Button + Breadcrumbs */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileDrawer}
          aria-label="Open workspace navigation"
          className="lg:hidden p-2 rounded-full border border-ink/10 dark:border-pearl/15 text-ink dark:text-pearl"
        >
          <Menu className="w-4 h-4" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs">
          <Link
            to="/app"
            className="font-medium text-ink/55 dark:text-pearl/55 hover:text-coral transition-colors"
          >
            DepthForge
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-ink/35 dark:text-pearl/35" />
          <span className="font-semibold text-ink dark:text-pearl">{currentLabel}</span>
        </nav>
      </div>

      {/* Right: Search, Notifications, Theme Toggle, Avatar Profile Menu */}
      <div className="flex items-center gap-2 sm:gap-3">
        <form onSubmit={handleSearchSubmit} className="hidden md:block relative">
          <Search className="w-3.5 h-3.5 text-ink/45 dark:text-pearl/45 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search projects..."
            className="w-48 lg:w-60 pl-8 pr-3 py-1.5 rounded-full border border-ink/10 dark:border-pearl/15 bg-pearl-50/80 dark:bg-ink-900/80 text-xs text-ink dark:text-pearl focus:outline-none focus:ring-2 focus:ring-coral"
          />
        </form>

        {/* Notifications Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((v) => !v);
              setProfileOpen(false);
            }}
            aria-label="Notifications"
            className="relative p-2 rounded-full border border-ink/10 dark:border-pearl/15 text-ink/80 dark:text-pearl/80 hover:border-coral hover:text-coral transition-colors"
          >
            <Bell className="w-4 h-4" />
            {recentRuns.length > 0 && (
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-coral" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-72 glass-card rounded-2xl p-3.5 shadow-glass z-40 space-y-2">
              <p className="text-xs font-bold text-ink dark:text-pearl">
                Recent Pipeline Activity
              </p>
              {recentRuns.length === 0 ? (
                <p className="text-[11px] text-ink/60 dark:text-pearl/60 py-2">
                  No recent generation notifications yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {recentRuns.map((run) => (
                    <Link
                      key={run.id}
                      to="/app/history"
                      onClick={() => setNotifOpen(false)}
                      className="block p-2 rounded-xl bg-pearl-200/60 dark:bg-ink-800/60 hover:border-coral/40 text-[11px]"
                    >
                      <p className="font-semibold text-ink dark:text-pearl truncate">
                        {run.title} — {run.status}
                      </p>
                      <p className="text-ink/55 dark:text-pearl/55">
                        {run.engine_executed} • {(run.duration_ms / 1000).toFixed(2)}s
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Theme Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="p-2 rounded-full border border-ink/10 dark:border-pearl/15 text-ink/80 dark:text-pearl/80 hover:border-coral hover:text-coral transition-colors"
        >
          {resolvedTheme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* User Avatar & Profile Menu */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((v) => !v);
              setNotifOpen(false);
            }}
            aria-label="Open profile menu"
            className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full border border-ink/10 dark:border-pearl/15 hover:border-coral transition-colors"
          >
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.fullName}
                className="w-7 h-7 rounded-full object-cover"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-ink text-pearl dark:bg-pearl dark:text-ink flex items-center justify-center text-[11px] font-bold">
                {(user?.fullName || "D").slice(0, 2).toUpperCase()}
              </div>
            )}
            <span className="hidden sm:inline text-xs font-semibold text-ink dark:text-pearl max-w-[110px] truncate">
              {user?.fullName}
            </span>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 glass-card rounded-2xl p-2 shadow-glass z-40 space-y-1">
              <div className="px-3 py-2 border-b border-ink/10 dark:border-pearl/10">
                <p className="text-xs font-bold text-ink dark:text-pearl truncate">
                  {user?.fullName}
                </p>
                <p className="text-[11px] text-ink/60 dark:text-pearl/60 truncate">
                  {user?.email}
                </p>
              </div>
              <Link
                to="/app/settings"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-ink/80 dark:text-pearl/80 hover:bg-pearl-200/70 dark:hover:bg-ink-800/70"
              >
                <Settings className="w-3.5 h-3.5 text-coral" /> Account Settings
              </Link>
              <Link
                to="/app/help"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-ink/80 dark:text-pearl/80 hover:bg-pearl-200/70 dark:hover:bg-ink-800/70"
              >
                <LifeBuoy className="w-3.5 h-3.5 text-coral" /> Help & Support
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-coral hover:bg-coral/10 text-left"
              >
                <LogOut className="w-3.5 h-3.5" /> Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
