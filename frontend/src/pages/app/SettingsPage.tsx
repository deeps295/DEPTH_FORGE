import React, { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { AppLayout } from "../../components/layout/AppLayout";
import { GlassCard } from "../../components/ui/GlassCard";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { MagneticButton } from "../../components/background/MotionPrimitives";
import { useAuth } from "../../context/AuthContext";
import { useTheme, type ThemeMode } from "../../context/ThemeContext";
import { fetchHealth, fetchWorkspaceStats } from "../../lib/api";
import {
  loadUserPreferences,
  saveUserPreferences,
  type UserPreferences,
} from "../../lib/preferences";
import type { BackendHealth, WorkspaceStats } from "../../types";

function formatBytes(bytes: number): string {
  if (bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const SettingsPage: React.FC = () => {
  const { user, updateProfile, requestPasswordReset, isSupabaseReady } = useAuth();
  const { theme, setTheme } = useTheme();

  const [fullName, setFullName] = useState(user?.fullName || "");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileStatus, setProfileStatus] = useState<string | null>(null);
  const [resetStatus, setResetStatus] = useState<string | null>(null);

  const [prefs, setPrefs] = useState<UserPreferences>(() => loadUserPreferences());
  const [prefsSavedMsg, setPrefsSavedMsg] = useState<string | null>(null);

  const [health, setHealth] = useState<BackendHealth | null>(null);
  const [stats, setStats] = useState<WorkspaceStats | null>(null);

  useEffect(() => {
    fetchHealth().then(setHealth).catch(() => setHealth(null));
    fetchWorkspaceStats(user?.id).then(setStats).catch(() => setStats(null));
  }, [user?.id]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileStatus(null);
    try {
      await updateProfile({ fullName, avatarUrl: avatarUrl || undefined });
      setProfileStatus("Profile updated.");
    } catch (err) {
      setProfileStatus(err instanceof Error ? err.message : "Failed to update profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePrefs = () => {
    saveUserPreferences(prefs);
    setPrefsSavedMsg("Generation and privacy preferences saved.");
    setTimeout(() => setPrefsSavedMsg(null), 3000);
  };

  const handlePasswordReset = async () => {
    if (!user?.email) return;
    const msg = await requestPasswordReset(user.email);
    setResetStatus(msg);
  };

  return (
    <AppLayout>
      <div className="space-y-6 max-w-4xl">
        <div>
          <StatusBadge tone="coral">Workspace & Account</StatusBadge>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink dark:text-pearl mt-1">
            Settings
          </h1>
        </div>

        {/* 1. Account Settings */}
        <GlassCard hoverable={false} className="p-6 space-y-3">
          <h2 className="text-lg font-bold text-ink dark:text-pearl">1. Account Settings</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-ink/75 dark:text-pearl/75">
            <p>
              <strong>Email:</strong> {user?.email}
            </p>
            <p>
              <strong>Authentication Mode:</strong>{" "}
              {isSupabaseReady ? "Supabase Cloud Auth" : "Local Preview Auth (PBKDF2)"}
            </p>
          </div>
          <div className="pt-1 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handlePasswordReset}
              className="px-4 py-2 rounded-full border border-ink/15 dark:border-pearl/15 text-xs font-semibold text-ink dark:text-pearl hover:border-coral hover:text-coral transition-colors"
            >
              Send Password Reset Link
            </button>
            {resetStatus && <span className="text-xs text-coral">{resetStatus}</span>}
          </div>
        </GlassCard>

        {/* 2. Profile */}
        <GlassCard hoverable={false} className="p-6 space-y-4">
          <h2 className="text-lg font-bold text-ink dark:text-pearl">2. Profile</h2>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-ink/75 dark:text-pearl/75 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-2xl border border-ink/12 dark:border-pearl/15 bg-pearl-50 dark:bg-ink-900 text-sm text-ink dark:text-pearl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink/75 dark:text-pearl/75 mb-1">
                  Avatar URL (optional)
                </label>
                <input
                  type="url"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2 rounded-2xl border border-ink/12 dark:border-pearl/15 bg-pearl-50 dark:bg-ink-900 text-sm text-ink dark:text-pearl"
                />
              </div>
            </div>
            {profileStatus && <p className="text-xs font-semibold text-coral">{profileStatus}</p>}
            <MagneticButton type="submit" variant="coral" disabled={savingProfile}>
              <Save className="w-4 h-4" />
              {savingProfile ? "Saving..." : "Save Profile"}
            </MagneticButton>
          </form>
        </GlassCard>

        {/* 3. Appearance (Light / Dark / System) */}
        <GlassCard hoverable={false} className="p-6 space-y-3">
          <h2 className="text-lg font-bold text-ink dark:text-pearl">3. Appearance</h2>
          <p className="text-xs text-ink/65 dark:text-pearl/65">
            Select Light (Pearl White default), Dark (Ink Navy), or follow your operating system theme.
          </p>
          <div className="flex flex-wrap gap-2.5">
            {(
              [
                { id: "light", label: "Light (Pearl White)" },
                { id: "dark", label: "Dark (Ink Navy)" },
                { id: "system", label: "System Default" },
              ] as { id: ThemeMode; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTheme(opt.id)}
                className={`px-4 py-2 rounded-full text-xs font-semibold border transition-colors ${
                  theme === opt.id
                    ? "bg-coral text-pearl border-coral shadow-coral"
                    : "border-ink/15 dark:border-pearl/15 text-ink dark:text-pearl hover:border-coral"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </GlassCard>

        {/* 4. Generation Preferences & 6. Privacy */}
        <GlassCard hoverable={false} className="p-6 space-y-5">
          <h2 className="text-lg font-bold text-ink dark:text-pearl">
            4. Generation Preferences & 6. Privacy
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-ink/75 dark:text-pearl/75 mb-1">
                Default Mesh Quality
              </label>
              <select
                value={prefs.defaultQuality}
                onChange={(e) =>
                  setPrefs((p) => ({ ...p, defaultQuality: e.target.value as any }))
                }
                className="w-full px-3 py-2 rounded-xl border border-ink/12 dark:border-pearl/15 bg-pearl-50 dark:bg-ink-900 text-ink dark:text-pearl"
              >
                <option value="draft">Fast Draft (96×96)</option>
                <option value="balanced">Balanced (144×144)</option>
                <option value="high">High Detail (200×200)</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-ink/75 dark:text-pearl/75 mb-1">
                Default Output Format
              </label>
              <select
                value={prefs.defaultOutputFormat}
                onChange={(e) =>
                  setPrefs((p) => ({
                    ...p,
                    defaultOutputFormat: e.target.value as "glb" | "obj" | "stl",
                  }))
                }
                className="w-full px-3 py-2 rounded-xl border border-ink/12 dark:border-pearl/15 bg-pearl-50 dark:bg-ink-900 text-ink dark:text-pearl"
              >
                <option value="glb">GLB (Web & PBR Textures)</option>
                <option value="obj">OBJ (Wavefront)</option>
                <option value="stl">STL (3D Printing)</option>
              </select>
            </div>
          </div>

          <div className="space-y-2.5 text-xs text-ink/80 dark:text-pearl/80">
            <label className="flex items-center justify-between cursor-pointer">
              <span>Enable automatic background removal by default</span>
              <input
                type="checkbox"
                checked={prefs.defaultRemoveBackground}
                onChange={(e) =>
                  setPrefs((p) => ({ ...p, defaultRemoveBackground: e.target.checked }))
                }
                className="rounded text-coral"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Preserve original colours & UV texture atlas by default</span>
              <input
                type="checkbox"
                checked={prefs.defaultPreserveColors}
                onChange={(e) =>
                  setPrefs((p) => ({ ...p, defaultPreserveColors: e.target.checked }))
                }
                className="rounded text-coral"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Privacy: Publish newly saved projects to Public Gallery by default</span>
              <input
                type="checkbox"
                checked={prefs.defaultPublicVisibility}
                onChange={(e) =>
                  setPrefs((p) => ({ ...p, defaultPublicVisibility: e.target.checked }))
                }
                className="rounded text-coral"
              />
            </label>
          </div>

          <div className="flex items-center gap-3">
            <MagneticButton type="button" variant="navy" onClick={handleSavePrefs}>
              Save Preferences
            </MagneticButton>
            {prefsSavedMsg && <span className="text-xs font-semibold text-coral">{prefsSavedMsg}</span>}
          </div>
        </GlassCard>

        {/* 5. Storage */}
        <GlassCard hoverable={false} className="p-6 space-y-3">
          <h2 className="text-lg font-bold text-ink dark:text-pearl">5. Storage</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-pearl-200/65 dark:bg-ink-800/65">
              <span className="text-ink/55 dark:text-pearl/55 block">Workspace Storage Used</span>
              <strong className="text-sm text-ink dark:text-pearl">
                {stats ? formatBytes(stats.storage_used_bytes) : "—"}
              </strong>
            </div>
            <div className="p-3 rounded-xl bg-pearl-200/65 dark:bg-ink-800/65">
              <span className="text-ink/55 dark:text-pearl/55 block">Saved Projects</span>
              <strong className="text-sm text-ink dark:text-pearl">
                {stats ? stats.total_projects : "—"}
              </strong>
            </div>
            <div className="p-3 rounded-xl bg-pearl-200/65 dark:bg-ink-800/65">
              <span className="text-ink/55 dark:text-pearl/55 block">Generation Runs</span>
              <strong className="text-sm text-ink dark:text-pearl">
                {stats ? stats.models_generated : "—"}
              </strong>
            </div>
          </div>
        </GlassCard>

        {/* 7. About */}
        <GlassCard hoverable={false} className="p-6 space-y-2">
          <h2 className="text-lg font-bold text-ink dark:text-pearl">7. About DepthForge</h2>
          <p className="text-xs text-ink/75 dark:text-pearl/75 leading-relaxed">
            <strong>DepthForge</strong> — Transform Images Into Dimensions.
            {health
              ? ` Backend v${health.version} active (${health.active_default_engine}).`
              : " Start FastAPI backend on port 8000 for live diagnostics."}
          </p>
          <p className="text-[11px] text-ink/55 dark:text-pearl/55">
            Supports MIT-licensed VAST-AI-Research/TripoSR on CUDA GPUs and CPU-compatible Depth-to-Mesh PBR reconstruction.
          </p>
        </GlassCard>
      </div>
    </AppLayout>
  );
};
