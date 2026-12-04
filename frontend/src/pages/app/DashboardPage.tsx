import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Boxes,
  CheckCircle2,
  FolderKanban,
  HardDrive,
  Plus,
  Sparkles,
} from "lucide-react";
import { AppLayout } from "../../components/layout/AppLayout";
import { GlassCard } from "../../components/ui/GlassCard";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { MagneticButton } from "../../components/background/MotionPrimitives";
import { useAuth } from "../../context/AuthContext";
import {
  fetchHealth,
  fetchProjects,
  fetchWorkspaceStats,
  resolveBackendUrl,
} from "../../lib/api";
import type { BackendHealth, ProjectItem, WorkspaceStats } from "../../types";

function formatBytes(bytes: number): string {
  if (bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [health, setHealth] = useState<BackendHealth | null>(null);
  const [backendOffline, setBackendOffline] = useState(false);
  const [stats, setStats] = useState<WorkspaceStats | null>(null);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      fetchHealth(),
      fetchWorkspaceStats(user?.id),
      fetchProjects(user?.id),
    ]).then(([healthRes, statsRes, projRes]) => {
      if (!active) return;
      if (healthRes.status === "fulfilled") {
        setHealth(healthRes.value);
        setBackendOffline(false);
      } else {
        setBackendOffline(true);
      }
      if (statsRes.status === "fulfilled") setStats(statsRes.value);
      if (projRes.status === "fulfilled") setProjects(projRes.value);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [user?.id]);

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* 9.3 Dashboard Home Header */}
        <GlassCard
          hoverable={false}
          className="p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6"
        >
          <div className="space-y-2">
            <StatusBadge tone="coral">DepthForge Studio Workspace</StatusBadge>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-ink dark:text-pearl">
              Welcome back, {user?.fullName || "Creator"}
            </h1>
            <p className="text-sm text-ink/70 dark:text-pearl/70">
              Ready to create something in 3D?
            </p>
          </div>
          <MagneticButton variant="coral" size="lg" onClick={() => navigate("/app/studio")}>
            <Plus className="w-4 h-4" /> Create New 3D Model
          </MagneticButton>
        </GlassCard>

        {backendOffline && (
          <div className="rounded-2xl border border-coral/35 bg-coral/10 px-4 py-3 text-xs text-coral font-medium">
            FastAPI backend is currently unreachable. Start the backend server on port 8000 to load live database statistics and run 3D reconstructions.
          </div>
        )}

        {/* 9.3 Real Database-Backed Statistics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <GlassCard className="p-5 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-ink/60 dark:text-pearl/60">
              <span>Total Projects</span>
              <FolderKanban className="w-4 h-4 text-coral" />
            </div>
            <p className="text-3xl font-extrabold text-ink dark:text-pearl">
              {loading ? "—" : stats ? stats.total_projects : 0}
            </p>
            <p className="text-xs text-ink/55 dark:text-pearl/55">
              Saved in workspace records
            </p>
          </GlassCard>

          <GlassCard className="p-5 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-ink/60 dark:text-pearl/60">
              <span>Models Generated</span>
              <Sparkles className="w-4 h-4 text-coral" />
            </div>
            <p className="text-3xl font-extrabold text-ink dark:text-pearl">
              {loading ? "—" : stats ? stats.models_generated : 0}
            </p>
            <p className="text-xs text-ink/55 dark:text-pearl/55">
              Total reconstruction jobs
            </p>
          </GlassCard>

          <GlassCard className="p-5 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-ink/60 dark:text-pearl/60">
              <span>Completed Generations</span>
              <CheckCircle2 className="w-4 h-4 text-coral" />
            </div>
            <p className="text-3xl font-extrabold text-ink dark:text-pearl">
              {loading ? "—" : stats ? stats.completed_generations : 0}
            </p>
            <p className="text-xs text-ink/55 dark:text-pearl/55">
              {health
                ? `Engine: ${health.active_default_engine}`
                : "Verified completed meshes"}
            </p>
          </GlassCard>

          <GlassCard className="p-5 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-ink/60 dark:text-pearl/60">
              <span>Storage Used</span>
              <HardDrive className="w-4 h-4 text-coral" />
            </div>
            <p className="text-3xl font-extrabold text-ink dark:text-pearl">
              {loading ? "—" : stats ? formatBytes(stats.storage_used_bytes) : "0 KB"}
            </p>
            <p className="text-xs text-ink/55 dark:text-pearl/55">
              Source images & 3D exports
            </p>
          </GlassCard>
        </div>

        {/* 9.3 Recent Projects */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-ink dark:text-pearl">Recent Projects</h2>
            <Link
              to="/app/projects"
              className="text-xs font-semibold text-coral hover:underline"
            >
              View all projects
            </Link>
          </div>

          {projects.length === 0 ? (
            <GlassCard hoverable={false} className="p-10 text-center space-y-3">
              <Boxes className="w-10 h-10 text-coral mx-auto" />
              <h3 className="text-lg font-bold text-ink dark:text-pearl">
                No 3D models created yet
              </h3>
              <p className="text-xs text-ink/65 dark:text-pearl/65 max-w-md mx-auto">
                Upload your first JPG or PNG object photo in AI Studio to generate an interactive 3D model and save it to your workspace.
              </p>
              <div className="pt-1">
                <MagneticButton variant="coral" onClick={() => navigate("/app/studio")}>
                  <Plus className="w-4 h-4" /> Create New Model
                </MagneticButton>
              </div>
            </GlassCard>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {projects.slice(0, 6).map((proj) => (
                <GlassCard key={proj.id} className="p-4 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="h-44 rounded-2xl bg-pearl-200/70 dark:bg-ink-800/70 overflow-hidden flex items-center justify-center">
                      <img
                        src={resolveBackendUrl(proj.preprocessed_image_url)}
                        alt={proj.title}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-ink dark:text-pearl truncate">
                        {proj.title}
                      </h3>
                      <StatusBadge tone="coral">{proj.status}</StatusBadge>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-ink/60 dark:text-pearl/60">
                      <span>{new Date(proj.created_at).toLocaleDateString()}</span>
                      <span className="font-semibold text-ink/80 dark:text-pearl/80">
                        GLB • OBJ • STL
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate(`/app/projects/${proj.id}`)}
                    className="w-full py-2 rounded-full bg-ink text-pearl dark:bg-pearl dark:text-ink text-xs font-semibold hover:bg-coral hover:text-pearl transition-colors"
                  >
                    Open Project
                  </button>
                </GlassCard>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
};
