import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock, Mail, ArrowRight } from "lucide-react";
import { AuthLayout } from "../../components/layout/AuthLayout";
import { GlassCard } from "../../components/ui/GlassCard";
import { MagneticButton } from "../../components/background/MotionPrimitives";
import { useAuth } from "../../context/AuthContext";

export const LoginPage: React.FC = () => {
  const { user, login, loginWithGoogle, isSupabaseReady } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from || "/app";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      navigate(redirectTo, { replace: true });
    }
  }, [user, navigate, redirectTo]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError("Please enter both your email and password.");
      return;
    }
    setSubmitting(true);
    try {
      await login(email, password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    try {
      await loginWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in unavailable.");
    }
  };

  return (
    <AuthLayout>
      <section className="max-w-md w-full mx-auto">
        <GlassCard hoverable={false} className="p-7 sm:p-9 space-y-6">
          <div className="space-y-2 text-center">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-ink dark:text-pearl">
              Welcome back
            </h1>
            <p className="text-sm text-ink/65 dark:text-pearl/65">
              Sign in to access DepthForge and your 3D workspace.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-coral/40 bg-coral/10 px-4 py-3 text-xs font-medium text-coral"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-ink/80 dark:text-pearl/80 mb-1.5">
                Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-ink/45 dark:text-pearl/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-ink/12 dark:border-pearl/15 bg-pearl-50 dark:bg-ink-900 text-sm text-ink dark:text-pearl focus:outline-none focus:ring-2 focus:ring-coral"
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-ink/80 dark:text-pearl/80">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-coral hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-ink/45 dark:text-pearl/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-10 py-2.5 rounded-2xl border border-ink/12 dark:border-pearl/15 bg-pearl-50 dark:bg-ink-900 text-sm text-ink dark:text-pearl focus:outline-none focus:ring-2 focus:ring-coral"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink/50 dark:text-pearl/50 hover:text-coral"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <MagneticButton
              type="submit"
              variant="coral"
              disabled={submitting}
              className="w-full py-3"
            >
              {submitting ? "Signing in..." : "Sign In"}
              {!submitting && <ArrowRight className="w-4 h-4" />}
            </MagneticButton>
          </form>

          {isSupabaseReady && (
            <button
              type="button"
              onClick={handleGoogle}
              className="w-full py-2.5 px-4 rounded-full border border-ink/15 dark:border-pearl/15 text-xs font-semibold text-ink dark:text-pearl hover:border-coral transition-colors"
            >
              Continue with Google
            </button>
          )}

          <p className="text-center text-xs text-ink/65 dark:text-pearl/65">
            New to DepthForge?{" "}
            <Link to="/signup" className="font-semibold text-coral hover:underline">
              Create an account
            </Link>
          </p>
        </GlassCard>
      </section>
    </AuthLayout>
  );
};
