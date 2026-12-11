import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Download, Save, Trash2 } from "lucide-react";
import { AppLayout } from "../../components/layout/AppLayout";
import { GlassCard } from "../../components/ui/GlassCard";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { MagneticButton } from "../../components/background/MotionPrimitives";
import { ModelViewer } from "../../components/three/ModelViewer3D";
import { useAuth } from "../../context/AuthContext";
import {
  deleteProject,
  downloadModelFile,
  fetchProjectById,
  resolveBackendUrl,
  updateProject,
} from "../../lib/api";
import type { ProjectItem } from "../../types";

export const ProjectDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [project, setProject] = useState<ProjectItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [wireframe, setWireframe] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    if (!id) return;
    fetchProjectById(id)
      .then((data) => {
        setProject(data);
        setTitle(data.title);
        setDescription(data.description);
        setIsPublic(data.is_public);
      })
      .catch(() => setProject(null))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    setSavedMsg(null);
    try {
      const updated = await updateProject(id, { title, description, is_public: isPublic });
      setProject(updated);
      setSavedMsg("Changes saved.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    await deleteProject(id, user?.id);
    navigate("/app/projects");
  };

  if (loading) {
    return (
      <AppLayout>
        <p className="text-sm text-ink/60 dark:text-pearl/60 p-6">Loading project...</p>
      </AppLayout>
    );
  }

  if (!project) {
    return (
      <AppLayout>
        <GlassCard hoverable={false} className="p-8 text-center space-y-3">
          <p className="text-base font-bold text-ink dark:text-pearl">Project not found</p>
          <Link to="/app/projects" className="text-xs font-semibold text-coral hover:underline">
            Back to My Projects
          </Link>
        </GlassCard>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <Link
              to="/app/projects"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink/65 dark:text-pearl/65 hover:text-coral"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Projects
            </Link>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-ink dark:text-pearl">
              {project.title}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setWireframe((w) => !w)}
              className={`px-4 py-2 rounded-full text-xs font-semibold border ${
                wireframe
                  ? "border-coral bg-coral/10 text-coral"
                  : "border-ink/15 dark:border-pearl/15 text-ink dark:text-pearl"
              }`}
            >
              {wireframe ? "Solid View" : "Wireframe"}
            </button>
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              className="px-4 py-2 rounded-full text-xs font-semibold border border-coral/35 text-coral hover:bg-coral hover:text-pearl transition-colors inline-flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-5">
            <ModelViewer
              glbUrl={resolveBackendUrl(project.glb_url)}
              wireframe={wireframe}
              autoRotate
              heightClass="h-[460px]"
            />

            <div className="grid grid-cols-3 gap-4">
              {[
                { label: "Original Image", url: project.source_image_url },
                { label: "Segmented Subject", url: project.preprocessed_image_url },
                { label: "Depth Map", url: project.depth_map_url },
              ].map((img) => (
                <GlassCard key={img.label} hoverable={false} className="p-3 space-y-2">
                  <p className="text-[11px] font-bold text-ink/70 dark:text-pearl/70">
                    {img.label}
                  </p>
                  <img
                    src={resolveBackendUrl(img.url)}
                    alt={img.label}
                    className="h-28 w-full object-contain rounded-xl bg-pearl-200/60 dark:bg-ink-800/60"
                  />
                </GlassCard>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-5">
            <GlassCard hoverable={false} className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-ink dark:text-pearl">Model Metadata</h2>
                <StatusBadge tone="coral">{project.engine_used}</StatusBadge>
              </div>
              <div className="text-xs space-y-2 text-ink/75 dark:text-pearl/75">
                <p>
                  <strong>Category:</strong> {project.category}
                </p>
                <p>
                  <strong>Created:</strong> {new Date(project.created_at).toLocaleString()}
                </p>
                <p>
                  <strong>Vertices:</strong> {project.vertex_count.toLocaleString()}
                </p>
                <p>
                  <strong>Faces:</strong> {project.face_count.toLocaleString()}
                </p>
                <p>
                  <strong>Dimensions:</strong> {project.dimensions.width} ×{" "}
                  {project.dimensions.height} × {project.dimensions.depth}
                </p>
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                {project.glb_url && (
                  <button
                    type="button"
                    onClick={() =>
                      void downloadModelFile(
                        `/api/download/${project.id}?fmt=glb`,
                        `${project.title.replace(/[^a-z0-9_-]+/gi, "-").toLowerCase() || project.id}.glb`
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-coral text-pearl text-xs font-semibold hover:bg-coral-600 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" /> GLB
                  </button>
                )}
                {project.obj_url && (
                  <button
                    type="button"
                    onClick={() =>
                      void downloadModelFile(
                        `/api/download/${project.id}?fmt=obj`,
                        `${project.title.replace(/[^a-z0-9_-]+/gi, "-").toLowerCase() || project.id}.obj`
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-ink text-pearl dark:bg-pearl dark:text-ink text-xs font-semibold hover:bg-coral hover:text-pearl transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" /> OBJ
                  </button>
                )}
                {project.stl_url && (
                  <button
                    type="button"
                    onClick={() =>
                      void downloadModelFile(
                        `/api/download/${project.id}?fmt=stl`,
                        `${project.title.replace(/[^a-z0-9_-]+/gi, "-").toLowerCase() || project.id}.stl`
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-ink text-pearl dark:bg-pearl dark:text-ink text-xs font-semibold hover:bg-coral hover:text-pearl transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" /> STL
                  </button>
                )}
              </div>
            </GlassCard>

            <GlassCard hoverable={false} className="p-5">
              <form onSubmit={handleSave} className="space-y-3">
                <h2 className="text-base font-bold text-ink dark:text-pearl">Project Information</h2>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-ink/12 dark:border-pearl/15 bg-pearl-50 dark:bg-ink-900 text-xs text-ink dark:text-pearl"
                />
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-ink/12 dark:border-pearl/15 bg-pearl-50 dark:bg-ink-900 text-xs text-ink dark:text-pearl"
                />
                <label className="flex items-center gap-2 text-xs text-ink/75 dark:text-pearl/75 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPublic}
                    onChange={(e) => setIsPublic(e.target.checked)}
                    className="rounded text-coral"
                  />
                  Visible in Public Gallery
                </label>
                {savedMsg && <p className="text-xs text-coral font-medium">{savedMsg}</p>}
                <MagneticButton type="submit" variant="coral" disabled={saving} className="w-full">
                  <Save className="w-3.5 h-3.5" />
                  {saving ? "Saving..." : "Update Project"}
                </MagneticButton>
              </form>
            </GlassCard>
          </div>
        </div>
      </div>

      {confirmDeleteOpen && (
        <div className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-card rounded-[24px] max-w-sm w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-ink dark:text-pearl">Delete Project?</h3>
            <p className="text-xs text-ink/70 dark:text-pearl/70">
              Permanently remove <strong>{project.title}</strong> from your projects?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(false)}
                className="px-4 py-2 rounded-full text-xs font-semibold border border-ink/15 dark:border-pearl/15 text-ink dark:text-pearl"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="px-4 py-2 rounded-full text-xs font-semibold bg-coral text-pearl hover:bg-coral-600"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
};
