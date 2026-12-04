import React, { useState } from "react";
import { AmbientBackground } from "../background/AmbientBackground";
import { AppSidebar } from "./AppSidebar";
import { AppTopbar } from "./AppTopbar";

export const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="min-h-screen relative">
      <AmbientBackground />

      <div className="max-w-[1460px] mx-auto px-4 sm:px-6 py-4 lg:py-6 flex gap-6">
        {/* Desktop Persistent Collapsible Sidebar */}
        <div
          className={`hidden lg:block shrink-0 sticky top-6 h-[calc(100vh-3rem)] transition-all duration-300 ${
            sidebarCollapsed ? "w-20" : "w-64"
          }`}
        >
          <AppSidebar
            collapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          />
        </div>

        {/* Mobile Drawer */}
        {drawerOpen && (
          <div className="lg:hidden fixed inset-0 z-50 bg-ink/40 backdrop-blur-sm p-4 flex">
            <div className="w-72 h-full">
              <AppSidebar onNavigate={() => setDrawerOpen(false)} />
            </div>
            <div className="flex-1" onClick={() => setDrawerOpen(false)} />
          </div>
        )}

        {/* Main Workspace Column */}
        <div className="flex-1 min-w-0 flex flex-col gap-6 pb-12">
          <AppTopbar onOpenMobileDrawer={() => setDrawerOpen(true)} />
          <main className="min-w-0">{children}</main>
        </div>
      </div>
    </div>
  );
};
