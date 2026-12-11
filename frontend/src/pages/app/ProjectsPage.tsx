import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Copy,
  Download,
  ExternalLink,
  FolderKanban,
  LayoutGrid,
  List,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { AppLayout } from "../../components/layout/AppLayout";
import { GlassCard } from "../../components/ui/GlassCard";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { MagneticButton } from "../../components/background/MotionPrimitives";
import { useAuth } from "../../context/AuthContext";
import {
  deleteProject,
  downloadModelFile,
  duplicateProject,
  fetchProjects,
  resolveBackendUrl,
  updateProject,
} from "../../lib/api";
import type { ProjectItem } from "../../types";

type SortMode = "newest" | "oldest" | "name" | "vertices";

export const ProjectsPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [query, setQuery] = useState(() => searchParams.get("q") || "");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [visibilityFilter, setVisibilityFilter] = useState<"all" | "public" | "private">("all");
  const [sortBy, setSortBy] = useState<SortMode>("newest");

  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [renameTarget, setRenameTarget] = useState<ProjectItem | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<ProjectItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const qParam = searchParams.get("q");
    if (qParam !== null) setQuery(qParam);
  }, [searchParams]);

  useEffect(() => {
    if (!user?.id) return;
    setLoading(true);
    fetchProjects(user.id)
      .then(setProjects)
      .catch(() => setProjects([]))
      .finally(() => setLoading(false));
  }, [user?.id]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(projects.map((p) => p.category).filter(Boolean)));
    return ["All", ...unique];
  }, [projects]);

  const visibleProjects = useMemo(() => {
    const filtered = projects.filter((p) => {
      const matchesQuery =
        p.title.toLowerCase().includes(query.toLowerCase()) ||
        p.category.toLowerCase().includes(query.toLowerCase());
      const matchesCategory = categoryFilter === "All" || p.category === categoryFilter;
      const matchesVisibility =
        visibilityFilter === "all" ||
        (visibilityFilter === "public" && p.is_public) ||
        (visibilityFilter === "private" && !p.is_public);
      return matchesQuery && matchesCategory && matchesVisibility;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "oldest") return a.created_at.localeCompare(b.created_at);
      if (sortBy === "name") return a.title.localeCompare(b.title);
      if (sortBy === "vertices") return b.vertex_count - a.vertex_count;
      return b.created_at.localeCompare(a.created_at);
    });
  }, [projects, query, categoryFilter, visibilityFilter, sortBy]);

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTarget || !renameValue.trim()) return;
    setBusyId(renameTarget.id);
    try {
      const updated = await updateProject(renameTarget.id, { title: renameValue.trim() });
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setRenameTarget(null);
    } finally {
      setBusyId(null);
    }
  };

  const handleDuplicate = async (proj: ProjectItem) => {
    setOpenMenuId(null);
    setBusyId(proj.id);
    try {
      const copy = await duplicateProject(proj.id, user?.id);
      setProjects((prev) => [copy, ...prev]);
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await deleteProject(deleteTarget.id, user?.id);
      setProjects((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setDeleteTarget(null);
    } finally {
      setBusyId(null);
    }
  };

  const renderMenu = (proj: ProjectItem) => (
    <div className="relative">
      <button
        type="button"
        aria-label={`Project actions for ${proj.title}`}
        onClick={(e) => {
          e.preventDefault();
          setOpenMenuId((cur) => (cur === proj.id ? null : proj.id));
        }}
        className="p-1.5 rounded-full text-ink/60 dark:text-pearl/60 hover:bg-pearl-200 dark:hover:bg-ink-800 hover:text-coral transition-colors"
      >
        <MoreVertical className="w-4 h-4" />
      </button>

      {openMenuId === proj.id && (
        <div className="absolute right-0 mt-1 w-44 glass-card rounded-2xl p-1.5 shadow-glass z-30 space-y-0.5 text-xs">
          <button
            type="button"
            onClick={() => {
              setOpenMenuId(null);
              navigate(`/app/projects/${proj.id}`);
            }}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-pearl-200/70 dark:hover:bg-ink-800/70 text-ink dark:text-pearl text-left"
          >
            <ExternalLink className="w-3.5 h-3.5 text-coral" /> Open Project
          </button>
          <button
            type="button"
            onClick={() => {
              setOpenMenuId(null);
              setRenameTarget(proj);
              setRenameValue(proj.title);
            }}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-pearl-200/70 dark:hover:bg-ink-800/70 text-ink dark:text-pearl text-left"
          >
            <Pencil className="w-3.5 h-3.5 text-coral" /> Rename
          </button>
          <button
            type="button"
            onClick={() => handleDuplicate(proj)}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-pearl-200/70 dark:hover:bg-ink-800/70 text-ink dark:text-pearl text-left"
          >
            <Copy className="w-3.5 h-3.5 text-coral" /> Duplicate
          </button>
          <button
            type="button"
            onClick={() => {
              setOpenMenuId(null);
              const safeTitle = proj.title.replace(/[^a-z0-9_-]+/gi, "-").toLowerCase() || proj.id;
              void downloadModelFile(`/api/download/${proj.id}?fmt=glb`, `${safeTitle}.glb`);
            }}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-pearl-200/70 dark:hover:bg-ink-800/70 text-ink dark:text-pearl text-left"
          >
            <Download className="w-3.5 h-3.5 text-coral" /> Download GLB
          </button>
          <button
            type="button"
            onClick={() => {
              setOpenMenuId(null);
              setDeleteTarget(proj);
            }}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-coral/10 text-coral font-semibold text-left"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete
          </button>
        </div>
      )}
    </div>
  );

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <StatusBadge tone="coral">Personal Asset Library</StatusBadge>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-ink dark:text-pearl mt-1">
              My Projects
            </h1>
          </div>
          <MagneticButton variant="coral" onClick={() => navigate("/app/studio")}>
            <Plus className="w-4 h-4" /> New 3D Model
          </MagneticButton>
        </div>

        {/* Search, Filter, Sort & Grid/List Bar */}
        <GlassCard hoverable={false} className="p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative min-w-[200px] flex-1 max-w-xs">
              <Search className="w-4 h-4 text-ink/45 dark:text-pearl/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search projects..."
                className="w-full pl-9 pr-4 py-2 rounded-full border border-ink/12 dark:border-pearl/15 bg-pearl-50 dark:bg-ink-900 text-xs text-ink dark:text-pearl focus:outline-none focus:ring-2 focus:ring-coral"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="px-3.5 py-2 rounded-full border border-ink/12 dark:border-pearl/15 bg-pearl-50 dark:bg-ink-900 text-xs text-ink dark:text-pearl"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  Category: {c}
                </option>
              ))}
            </select>

            <select
              value={visibilityFilter}
              onChange={(e) => setVisibilityFilter(e.target.value as "all" | "public" | "private")}
              aria-label="Filter by visibility"
              className="px-3.5 py-2 rounded-full border border-ink/12 dark:border-pearl/15 bg-pearl-50 dark:bg-ink-900 text-xs text-ink dark:text-pearl"
            >
              <option value="all">Visibility: All</option>
              <option value="private">Private Only</option>
              <option value="public">Public Only</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortMode)}
              aria-label="Sort projects"
              className="px-3.5 py-2 rounded-full border border-ink/12 dark:border-pearl/15 bg-pearl-50 dark:bg-ink-900 text-xs text-ink dark:text-pearl"
            >
              <option value="newest">Sort: Newest</option>
              <option value="oldest">Sort: Oldest</option>
              <option value="name">Sort: Name (A–Z)</option>
              <option value="vertices">Sort: Most Vertices</option>
            </select>
          </div>

          <div className="flex items-center gap-1 rounded-full border border-ink/12 dark:border-pearl/15 p-1">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-label="Grid view"
              className={`p-1.5 rounded-full transition-colors ${
                viewMode === "grid"
                  ? "bg-coral text-pearl"
                  : "text-ink/60 dark:text-pearl/60 hover:text-coral"
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-label="List view"
              className={`p-1.5 rounded-full transition-colors ${
                viewMode === "list"
                  ? "bg-coral text-pearl"
                  : "text-ink/60 dark:text-pearl/60 hover:text-coral"
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </GlassCard>

        {loading ? (
          <p className="text-sm text-ink/60 dark:text-pearl/60">Loading projects...</p>
        ) : visibleProjects.length === 0 ? (
          <GlassCard hoverable={false} className="p-10 text-center space-y-3">
            <FolderKanban className="w-10 h-10 text-coral mx-auto" />
            <h2 className="text-lg font-bold text-ink dark:text-pearl">No projects found</h2>
            <p className="text-xs text-ink/60 dark:text-pearl/60">
              Generate a 3D model in AI Studio and save it to your personal workspace.
            </p>
            <MagneticButton variant="navy" size="sm" onClick={() => navigate("/app/studio")}>
              Go to AI Studio
            </MagneticButton>
          </GlassCard>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleProjects.map((proj) => (
              <GlassCard key={proj.id} className="p-4 flex flex-col justify-between gap-3">
                <div className="space-y-3">
                  <Link
                    to={`/app/projects/${proj.id}`}
                    className="block h-44 rounded-2xl bg-pearl-200/70 dark:bg-ink-800/70 overflow-hidden"
                  >
                    <img
                      src={resolveBackendUrl(proj.preprocessed_image_url)}
                      alt={proj.title}
                      className="h-full w-full object-contain"
                    />
                  </Link>

                  <div className="flex items-start justify-between gap-2">
                    <Link to={`/app/projects/${proj.id}`} className="min-w-0 flex-1">
                      <h3 className="text-sm font-bold text-ink dark:text-pearl truncate hover:text-coral transition-colors">
                        {proj.title}
                      </h3>
                      <p className="text-[11px] text-ink/60 dark:text-pearl/60 mt-0.5">
                        {new Date(proj.created_at).toLocaleDateString()} • GLB / OBJ / STL
                      </p>
                    </Link>
                    {renderMenu(proj)}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-ink/8 dark:border-pearl/10">
                  <StatusBadge tone={proj.status === "completed" ? "coral" : "neutral"}>
                    {proj.status}
                  </StatusBadge>
                  <span className="text-[11px] text-ink/60 dark:text-pearl/60">
                    {proj.vertex_count.toLocaleString()} verts
                  </span>
                </div>
              </GlassCard>
            ))}
          </div>
        ) : (
          <GlassCard hoverable={false} className="p-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-ink/10 dark:border-pearl/10 text-ink/60 dark:text-pearl/60">
                  <th className="py-2.5 px-3 font-semibold">Project</th>
                  <th className="py-2.5 px-3 font-semibold">Category</th>
                  <th className="py-2.5 px-3 font-semibold">Date</th>
                  <th className="py-2.5 px-3 font-semibold">Format</th>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/8 dark:divide-pearl/10">
                {visibleProjects.map((proj) => (
                  <tr key={proj.id}>
                    <td className="py-3 px-3">
                      <Link
                        to={`/app/projects/${proj.id}`}
                        className="flex items-center gap-3 font-semibold text-ink dark:text-pearl hover:text-coral"
                      >
                        <img
                          src={resolveBackendUrl(proj.preprocessed_image_url)}
                          alt={proj.title}
                          className="w-10 h-10 rounded-xl object-contain bg-pearl-200/70 dark:bg-ink-800/70 shrink-0"
                        />
                        <span className="truncate max-w-[200px]">{proj.title}</span>
                      </Link>
                    </td>
                    <td className="py-3 px-3 text-ink/70 dark:text-pearl/70">{proj.category}</td>
                    <td className="py-3 px-3 text-ink/70 dark:text-pearl/70">
                      {new Date(proj.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-3 text-ink/70 dark:text-pearl/70">GLB / OBJ / STL</td>
                    <td className="py-3 px-3">
                      <StatusBadge tone="coral">{proj.status}</StatusBadge>
                    </td>
                    <td className="py-3 px-3 text-right">{renderMenu(proj)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </GlassCard>
        )}
      </div>

      {/* Rename Modal */}
      {renameTarget && (
        <div className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-card rounded-[24px] max-w-sm w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-ink dark:text-pearl">Rename Project</h3>
            <form onSubmit={handleRenameSubmit} className="space-y-4">
              <input
                type="text"
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                autoFocus
                required
                className="w-full px-3.5 py-2.5 rounded-2xl border border-ink/15 dark:border-pearl/15 bg-pearl-50 dark:bg-ink-900 text-sm text-ink dark:text-pearl"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRenameTarget(null)}
                  className="px-4 py-2 rounded-full text-xs font-semibold border border-ink/15 dark:border-pearl/15 text-ink dark:text-pearl"
                >
                  Cancel
                </button>
                <MagneticButton
                  type="submit"
                  variant="coral"
                  size="sm"
                  disabled={busyId === renameTarget.id}
                >
                  Save Name
                </MagneticButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-card rounded-[24px] max-w-sm w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-ink dark:text-pearl">Delete Project?</h3>
            <p className="text-xs text-ink/70 dark:text-pearl/70 leading-relaxed">
              Are you sure you want to delete <strong>{deleteTarget.title}</strong> from your projects? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-full text-xs font-semibold border border-ink/15 dark:border-pearl/15 text-ink dark:text-pearl"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === deleteTarget.id}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-full text-xs font-semibold bg-coral text-pearl hover:bg-coral-600 transition-colors"
              >
                {busyId === deleteTarget.id ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
};
