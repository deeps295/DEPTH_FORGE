import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock, Mail, User, ArrowRight, CheckCircle2 } from "lucide-react";
import { PublicLayout } from "../../components/layout/PublicLayout";
import { GlassCard } from "../../components/ui/GlassCard";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { MagneticButton } from "../../components/background/MotionPrimitives";
import { useAuth } from "../../context/AuthContext";

function evaluatePasswordStrength(pw: string) {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  const labels = ["Weak", "Fair", "Good", "Strong", "Very Strong"];
  return { score, label: labels[score] };
}

export const SignupPage: React.FC = () => {
  const { signup, isSupabaseReady } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verificationNotice, setVerificationNotice] = useState(false);

  const strength = useMemo(() => evaluatePasswordStrength(password), [password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!acceptedTerms) {
      setError("Please accept the Terms of Service to continue.");
      return;
    }

    setSubmitting(true);
    try {
      const { needsVerification } = await signup(fullName, email, password);
      if (needsVerification) {
        setVerificationNotice(true);
      } else {
        navigate("/app", { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <section className="max-w-md mx-auto px-4 py-12 sm:py-16">
        <GlassCard hoverable={false} className="p-7 sm:p-9 space-y-5">
          <div className="space-y-2 text-center">
            <StatusBadge tone={isSupabaseReady ? "coral" : "neutral"}>
              {isSupabaseReady ? "Supabase Account Creation" : "Local Preview Auth Mode"}
            </StatusBadge>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-ink dark:text-pearl">
              Create your account
            </h1>
            <p className="text-sm text-ink/65 dark:text-pearl/65">
              Start transforming 2D images into interactive 3D models.
            </p>
          </div>

          {verificationNotice ? (
            <div className="rounded-2xl border border-ink/12 dark:border-pearl/15 bg-pearl-200/70 dark:bg-ink-800/70 p-5 text-center space-y-3">
              <CheckCircle2 className="w-8 h-8 text-coral mx-auto" />
              <h2 className="text-base font-bold text-ink dark:text-pearl">
                Check your email
              </h2>
              <p className="text-xs text-ink/70 dark:text-pearl/70">
                We sent a confirmation link to <strong>{email}</strong>. Confirm your email and then sign in.
              </p>
              <Link
                to="/login"
                className="inline-block text-xs font-semibold text-coral hover:underline"
              >
                Go to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="rounded-2xl border border-coral/40 bg-coral/10 px-4 py-3 text-xs font-medium text-coral"
                >
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-ink/80 dark:text-pearl/80 mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-ink/45 dark:text-pearl/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-ink/12 dark:border-pearl/15 bg-pearl-50 dark:bg-ink-900 text-sm text-ink dark:text-pearl focus:outline-none focus:ring-2 focus:ring-coral"
                    required
                  />
                </div>
              </div>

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
                <label className="block text-xs font-semibold text-ink/80 dark:text-pearl/80 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-ink/45 dark:text-pearl/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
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

                {/* Password strength meter */}
                {password.length > 0 && (
                  <div className="mt-2 space-y-1">
                    <div className="grid grid-cols-4 gap-1.5">
                      {[1, 2, 3, 4].map((step) => (
                        <div
                          key={step}
                          className={`h-1.5 rounded-full transition-colors ${
                            strength.score >= step
                              ? strength.score >= 3
                                ? "bg-ink dark:bg-pearl"
                                : "bg-coral"
                              : "bg-ink/10 dark:bg-pearl/10"
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-[11px] text-ink/60 dark:text-pearl/60">
                      Strength: <strong>{strength.label}</strong> — mix uppercase, numbers & symbols.
                    </p>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink/80 dark:text-pearl/80 mb-1.5">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-ink/45 dark:text-pearl/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-ink/12 dark:border-pearl/15 bg-pearl-50 dark:bg-ink-900 text-sm text-ink dark:text-pearl focus:outline-none focus:ring-2 focus:ring-coral"
                    required
                  />
                </div>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-ink/70 dark:text-pearl/70 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 rounded border-ink/25 text-coral focus:ring-coral"
                />
                <span>
                  I agree to the DepthForge workspace terms and understand reconstructions are processed securely.
                </span>
              </label>

              <MagneticButton
                type="submit"
                variant="coral"
                disabled={submitting}
                className="w-full py-3"
              >
                {submitting ? "Creating Account..." : "Create Account"}
                {!submitting && <ArrowRight className="w-4 h-4" />}
              </MagneticButton>
            </form>
          )}

          <p className="text-center text-xs text-ink/65 dark:text-pearl/65">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-coral hover:underline">
              Sign in
            </Link>
          </p>
        </GlassCard>
      </section>
    </PublicLayout>
  );
};
