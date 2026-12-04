import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Mail } from "lucide-react";
import { PublicLayout } from "../../components/layout/PublicLayout";
import { GlassCard } from "../../components/ui/GlassCard";
import { MagneticButton } from "../../components/background/MotionPrimitives";
import { useAuth } from "../../context/AuthContext";

export const ForgotPasswordPage: React.FC = () => {
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (!email.trim()) {
      setError("Please enter your account email.");
      return;
    }
    setSubmitting(true);
    try {
      const msg = await requestPasswordReset(email);
      setMessage(msg);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send reset link.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <section className="max-w-md mx-auto px-4 py-16">
        <GlassCard hoverable={false} className="p-7 sm:p-9 space-y-5">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-extrabold text-ink dark:text-pearl">
              Reset your password
            </h1>
            <p className="text-sm text-ink/65 dark:text-pearl/65">
              Enter your email address and we will send password recovery instructions.
            </p>
          </div>

          {error && (
            <div className="rounded-2xl border border-coral/40 bg-coral/10 px-4 py-3 text-xs text-coral">
              {error}
            </div>
          )}

          {message && (
            <div className="rounded-2xl border border-ink/15 dark:border-pearl/15 bg-pearl-200/80 dark:bg-ink-800/80 px-4 py-3 text-xs text-ink dark:text-pearl">
              {message}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <Mail className="w-4 h-4 text-ink/45 dark:text-pearl/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-ink/12 dark:border-pearl/15 bg-pearl-50 dark:bg-ink-900 text-sm text-ink dark:text-pearl focus:outline-none focus:ring-2 focus:ring-coral"
                required
              />
            </div>
            <MagneticButton type="submit" variant="coral" disabled={submitting} className="w-full py-3">
              {submitting ? "Sending..." : "Send Reset Link"}
            </MagneticButton>
          </form>

          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink/70 dark:text-pearl/70 hover:text-coral"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
          </Link>
        </GlassCard>
      </section>
    </PublicLayout>
  );
};
