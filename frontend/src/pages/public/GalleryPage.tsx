import React, { useMemo, useState } from "react";
import { Eye, Search, X } from "lucide-react";
import { PublicLayout } from "../../components/layout/PublicLayout";
import { GlassCard } from "../../components/ui/GlassCard";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { ModelViewer } from "../../components/three/ModelViewer3D";
import { SampleCardPreview } from "../../components/three/SampleCardPreview";
import { GALLERY_CATEGORIES, SAMPLE_SHOWCASE_ASSETS } from "../../data/sampleAssets";
import type { SampleAsset } from "../../types";

export const GalleryPage: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [previewSample, setPreviewSample] = useState<SampleAsset | null>(null);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: SAMPLE_SHOWCASE_ASSETS.length };
    for (const s of SAMPLE_SHOWCASE_ASSETS) {
      counts[s.category] = (counts[s.category] || 0) + 1;
    }
    return counts;
  }, []);

  const visibleSamples = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SAMPLE_SHOWCASE_ASSETS.filter((s) => {
      const catOk = selectedCategory === "All" || s.category === selectedCategory;
      const queryOk =
        !q ||
        s.title.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q);
      return catOk && queryOk;
    });
  }, [selectedCategory, search]);

  return (
    <PublicLayout>
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div className="max-w-2xl space-y-3">
            <StatusBadge tone="coral">
              {SAMPLE_SHOWCASE_ASSETS.length} Curated 3D Models
            </StatusBadge>
            <h1 className="text-4xl font-extrabold text-ink dark:text-pearl">
              Interactive 3D Gallery
            </h1>
            <p className="text-ink/70 dark:text-pearl/70">
              Explore curated 3D models across Furniture, Electronics, Household, Mechanical, Fashion, Vehicles, Sculptures, and more — click any card to inspect live in 3D.
            </p>
          </div>

          <div className="relative w-full md:w-72 shrink-0">
            <Search className="w-4 h-4 text-ink/45 dark:text-pearl/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search chair, fan, fridge, car..."
              className="w-full pl-9 pr-4 py-2.5 rounded-full border border-ink/12 dark:border-pearl/15 bg-pearl-50 dark:bg-ink-900 text-xs text-ink dark:text-pearl focus:outline-none focus:ring-2 focus:ring-coral"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-6">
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
              {cat} ({categoryCounts[cat] ?? 0})
            </button>
          ))}
        </div>

        {visibleSamples.length === 0 ? (
          <GlassCard hoverable={false} className="p-10 text-center">
            <p className="text-sm text-ink/65 dark:text-pearl/65">
              No models match "{search}". Try another keyword or switch category.
            </p>
          </GlassCard>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleSamples.map((sample) => (
              <GlassCard key={sample.id} className="p-4 flex flex-col gap-3">
                <SampleCardPreview
                  shape={sample.presetShape}
                  title={sample.title}
                  heightClass="h-60"
                  onInspect3D={() => setPreviewSample(sample)}
                />
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-sm text-ink dark:text-pearl truncate">
                    {sample.title}
                  </h3>
                  <StatusBadge tone="neutral">{sample.category}</StatusBadge>
                </div>
                <p className="text-xs text-ink/65 dark:text-pearl/65 flex-1">
                  {sample.description}
                </p>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setPreviewSample(sample)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-coral hover:underline"
                  >
                    <Eye className="w-3.5 h-3.5" /> Inspect 3D
                  </button>
                </div>
              </GlassCard>
            ))}
          </div>
        )}
      </section>

      {previewSample && (
        <div className="fixed inset-0 z-50 bg-ink/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-card rounded-[24px] max-w-3xl w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <StatusBadge tone="neutral">{previewSample.category}</StatusBadge>
                <h3 className="text-xl font-bold text-ink dark:text-pearl mt-2">
                  {previewSample.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewSample(null)}
                aria-label="Close preview"
                className="p-2 rounded-full border border-ink/15 dark:border-pearl/15 text-ink dark:text-pearl hover:border-coral"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ModelViewer
              sampleShape={previewSample.presetShape}
              autoRotate
              heightClass="h-[380px]"
            />
            <p className="text-xs text-ink/70 dark:text-pearl/70">
              {previewSample.description}
            </p>
          </div>
        </div>
      )}
    </PublicLayout>
  );
};
