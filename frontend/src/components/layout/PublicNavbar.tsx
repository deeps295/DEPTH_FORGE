import React, { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, Moon, Sun, X, ArrowRight } from "lucide-react";
import { DepthForgeLogo } from "../brand/DepthForgeLogo";
import { PUBLIC_NAV_LINKS } from "../../config/navigation";
import { useTheme } from "../../context/ThemeContext";
import { useAuth } from "../../context/AuthContext";
import { MagneticButton } from "../background/MotionPrimitives";

export const PublicNavbar: React.FC = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { resolvedTheme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  const handleLinkClick = (to: string, e: React.MouseEvent) => {
    if (to.startsWith("/#")) {
      const id = to.slice(2);
      if (location.pathname === "/") {
        e.preventDefault();
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
      }
    }
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 px-4 sm:px-6 pt-3 sm:pt-4 pointer-events-none">
      <div
        className={`mx-auto pointer-events-auto transition-all duration-300 rounded-full border ${
          scrolled
            ? "max-w-5xl px-4 py-2 bg-pearl/85 dark:bg-ink-900/85 backdrop-blur-xl border-ink/12 dark:border-pearl/15 shadow-glass"
            : "max-w-6xl px-5 py-3 bg-pearl/72 dark:bg-ink-900/72 backdrop-blur-lg border-ink/8 dark:border-pearl/10 shadow-soft"
        }`}
      >
        <div className="flex items-center justify-between gap-4">
          <Link to="/" aria-label="DepthForge Home">
            <DepthForgeLogo size={scrolled ? "sm" : "md"} />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Primary Navigation">
            {PUBLIC_NAV_LINKS.map((item) => {
              const isHash = item.to.startsWith("/#");
              const isActive = isHash
                ? location.pathname === "/" && location.hash === item.to.slice(1)
                : location.pathname === item.to;

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={(e) => handleLinkClick(item.to, e)}
                  className={`relative px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
                    isActive
                      ? "text-pearl"
                      : "text-ink/75 dark:text-pearl/75 hover:text-ink dark:hover:text-pearl"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="public-nav-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-coral -z-10 shadow-coral"
                    />
                  )}
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-full border border-ink/10 dark:border-pearl/15 text-ink/80 dark:text-pearl/80 hover:border-coral/50 hover:text-coral transition-colors"
            >
              {resolvedTheme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <div className="hidden sm:block">
              <MagneticButton
                variant="coral"
                size="sm"
                onClick={() => navigate(user ? "/app" : "/signup")}
              >
                {user ? "Open Workspace" : "Get Started"}
                <ArrowRight className="w-3.5 h-3.5" />
              </MagneticButton>
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="lg:hidden p-2 rounded-full border border-ink/10 dark:border-pearl/15 text-ink dark:text-pearl"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="lg:hidden mx-auto max-w-md mt-3 pointer-events-auto glass-card rounded-[24px] p-4 shadow-glass"
          >
            <nav className="flex flex-col gap-1">
              {PUBLIC_NAV_LINKS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={(e) => handleLinkClick(item.to, e)}
                  className={`px-4 py-2.5 rounded-2xl text-sm font-medium transition-colors ${
                    location.pathname === item.to
                      ? "bg-coral text-pearl"
                      : "text-ink/80 dark:text-pearl/80 hover:bg-pearl-200/70 dark:hover:bg-ink-800/70"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            <div className="mt-3 pt-3 border-t border-ink/10 dark:border-pearl/10 flex gap-2">
              {user ? (
                <MagneticButton
                  variant="coral"
                  className="w-full"
                  onClick={() => navigate("/app")}
                >
                  Open Dashboard
                </MagneticButton>
              ) : (
                <>
                  <MagneticButton
                    variant="ghost"
                    className="flex-1"
                    onClick={() => navigate("/login")}
                  >
                    Log In
                  </MagneticButton>
                  <MagneticButton
                    variant="coral"
                    className="flex-1"
                    onClick={() => navigate("/signup")}
                  >
                    Get Started
                  </MagneticButton>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
