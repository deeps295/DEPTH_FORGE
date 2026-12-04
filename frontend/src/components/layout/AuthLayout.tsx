import React from "react";
import { Link, useLocation } from "react-router-dom";
import { Moon, Sun } from "lucide-react";
import { AmbientBackground } from "../background/AmbientBackground";
import { DepthForgeLogo } from "../brand/DepthForgeLogo";
import { useTheme } from "../../context/ThemeContext";

export const AuthLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { resolvedTheme, toggleTheme } = useTheme();
  const location = useLocation();
  const isLogin = location.pathname === "/login";

  return (
    <div className="min-h-screen flex flex-col relative">
      <AmbientBackground />

      <header className="w-full px-4 sm:px-6 pt-4 z-30">
        <div className="max-w-5xl mx-auto rounded-full px-5 py-3 glass-panel flex items-center justify-between gap-4 shadow-soft">
          <Link to="/login" aria-label="DepthForge">
            <DepthForgeLogo size="md" />
          </Link>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-full border border-ink/10 dark:border-pearl/15 text-ink/80 dark:text-pearl/80 hover:border-coral/50 hover:text-coral transition-colors"
            >
              {resolvedTheme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <Link
              to={isLogin ? "/signup" : "/login"}
              className="px-4 py-2 rounded-full bg-coral text-pearl text-xs font-semibold shadow-coral hover:bg-coral-600 transition-colors"
            >
              {isLogin ? "Create Account" : "Sign In"}
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8">{children}</main>
    </div>
  );
};
