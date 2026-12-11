import React, { useEffect, useMemo, useState } from "react";
import { Download, Eye, Search, X } from "lucide-react";
import { AppLayout } from "../../components/layout/AppLayout";
import { GlassCard } from "../../components/ui/GlassCard";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { ModelViewer } from "../../components/three/ModelViewer3D";
import { SampleCardPreview } from "../../components/three/SampleCardPreview";
import { GALLERY_CATEGORIES, SAMPLE_SHOWCASE_ASSETS } from "../../data/sampleAssets";
import { downloadModelFile, fetchProjects, resolveBackendUrl } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import type { ProjectItem, SampleAsset } from "../../types";

type PreviewItem =
  | { kind: "generated"; project: ProjectItem }
  | { kind: "sample"; sample: SampleAsset };

export const AppGalleryPage: React.FC = () => {
  const { user } = useAuth();
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [previewItem, setPreviewItem] = useState<PreviewItem | null>(null);

  useEffect(() => {
    fetchProjects(user?.id)
      .then(setProjects)
      .catch(() => setProjects([]));
  }, [user?.id]);

  const filteredProjects = useMemo(
    () =>
      projects.filter((p) => {
        const matchCat = selectedCategory === "All" || p.category === selectedCategory;
        const matchQuery =
          p.title.toLowerCase().includes(search.toLowerCase()) ||
          p.category.toLowerCase().includes(search.toLowerCase());
        return matchCat && matchQuery;
      }),
    [projects, selectedCategory, search]
  );

  const filteredSamples = useMemo(
    () =>
      SAMPLE_SHOWCASE_ASSETS.filter((s) => {
        const matchCat = selectedCategory === "All" || s.category === selectedCategory;
        const matchQuery =
          s.title.toLowerCase().includes(search.toLowerCase()) ||
          s.description.toLowerCase().includes(search.toLowerCase()) ||
          s.category.toLowerCase().includes(search.toLowerCase());
        return matchCat && matchQuery;
      }),
    [selectedCategory, search]
  );

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <StatusBadge tone="coral">3D Asset Library</StatusBadge>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-ink dark:text-pearl mt-1">
              3D Gallery
            </h1>
            <p className="text-sm text-ink/65 dark:text-pearl/65">
              Inspect your generated models separately from MIT-licensed sample reference assets.
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-ink/45 dark:text-pearl/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search 3D models..."
              className="w-full pl-9 pr-4 py-2 rounded-full border border-ink/12 dark:border-pearl/15 bg-pearl-50 dark:bg-ink-900 text-xs text-ink dark:text-pearl focus:outline-none focus:ring-2 focus:ring-coral"
            />
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-2">
          {GALLERY_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                selectedCategory === cat
                  ? "bg-coral text-pearl shadow-coral"
                  : "glass-panel text-ink/75 dark:text-pearl/75 hover:text-coral"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* User Generated Models */}
        {filteredProjects.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-ink/65 dark:text-pearl/65">
              Your Generated Models ({filteredProjects.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredProjects.map((p) => (
                <GlassCard key={p.id} className="p-4 space-y-3">
                  <ModelViewer
                    glbUrl={resolveBackendUrl(p.glb_url)}
                    autoRotate
                    showGrid={false}
                    heightClass="h-56"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-ink dark:text-pearl truncate">
                      {p.title}
                    </h3>
                    <StatusBadge tone="coral">User Generated</StatusBadge>
                  </div>
                  <div className="flex items-center justify-between text-xs text-ink/60 dark:text-pearl/60">
                    <span>
                      {p.category} • {p.vertex_count.toLocaleString()} verts
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewItem({ kind: "generated", project: p })}
                      className="inline-flex items-center gap-1 font-semibold text-coral hover:underline"
                    >
                      <Eye className="w-3.5 h-3.5" /> Details
                    </button>
                  </div>
                </GlassCard>
              ))}
            </div>
          </div>
        )}

        {/* Licensed Sample Reference Assets */}
        <div className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-ink/65 dark:text-pearl/65">
            Sample Models ({filteredSamples.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredSamples.map((sample) => (
              <GlassCard key={sample.id} className="p-4 space-y-3">
                <SampleCardPreview
                  shape={sample.presetShape}
                  title={sample.title}
                  heightClass="h-56"
                  onInspect3D={() => setPreviewItem({ kind: "sample", sample })}
                />
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-ink dark:text-pearl truncate">
                    {sample.title}
                  </h3>
                  <StatusBadge tone="neutral">Sample</StatusBadge>
                </div>
                <div className="flex items-center justify-between text-xs text-ink/60 dark:text-pearl/60">
                  <span>{sample.category}</span>
                  <button
                    type="button"
                    onClick={() => setPreviewItem({ kind: "sample", sample })}
                    className="inline-flex items-center gap-1 font-semibold text-coral hover:underline"
                  >
                    <Eye className="w-3.5 h-3.5" /> Preview
                  </button>
                </div>
              </GlassCard>
            ))}
          </div>
        </div>
      </div>

      {/* Model Preview & Details Modal */}
      {previewItem && (
        <div className="fixed inset-0 z-50 bg-ink/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-card rounded-[24px] max-w-3xl w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <StatusBadge tone={previewItem.kind === "generated" ? "coral" : "neutral"}>
                  {previewItem.kind === "generated"
                    ? "Your 3D Model"
                    : "Sample Model"}
                </StatusBadge>
                <h3 className="text-xl font-bold text-ink dark:text-pearl mt-2">
                  {previewItem.kind === "generated"
                    ? previewItem.project.title
                    : previewItem.sample.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                aria-label="Close preview"
                className="p-2 rounded-full border border-ink/15 dark:border-pearl/15 text-ink dark:text-pearl hover:border-coral"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {previewItem.kind === "generated" ? (
              <>
                <ModelViewer
                  glbUrl={resolveBackendUrl(previewItem.project.glb_url)}
                  autoRotate
                  heightClass="h-[380px]"
                />
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-ink/75 dark:text-pearl/75">
                  <div>
                    <strong>Category:</strong> {previewItem.project.category} •{" "}
                    <strong>Engine:</strong> {previewItem.project.engine_used} •{" "}
                    <strong>Geometry:</strong> {previewItem.project.vertex_count.toLocaleString()} verts /{" "}
                    {previewItem.project.face_count.toLocaleString()} faces
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void downloadModelFile(
                        `/api/download/${previewItem.project.id}?fmt=glb`,
                        `${previewItem.project.title.replace(/[^a-z0-9_-]+/gi, "-").toLowerCase() || previewItem.project.id}.glb`
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-coral text-pearl font-semibold hover:bg-coral-600"
                  >
                    <Download className="w-3.5 h-3.5" /> Download GLB
                  </button>
                </div>
              </>
            ) : (
              <>
                <ModelViewer
                  sampleShape={previewItem.sample.presetShape}
                  autoRotate
                  heightClass="h-[380px]"
                />
                <p className="text-xs text-ink/70 dark:text-pearl/70">
                  {previewItem.sample.description}
                </p>
              </>
            )}
          </div>
        </div>
      )}
    </AppLayout>
  );
};
