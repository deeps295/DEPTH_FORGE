import React, { useState } from "react";
import { PublicLayout } from "../../components/layout/PublicLayout";
import { GlassCard } from "../../components/ui/GlassCard";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { ModelViewer3D } from "../../components/three/ModelViewer3D";
import { GALLERY_CATEGORIES, SAMPLE_SHOWCASE_ASSETS } from "../../data/sampleAssets";

export const GalleryPage: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState("All");

  const visibleSamples =
    selectedCategory === "All"
      ? SAMPLE_SHOWCASE_ASSETS
      : SAMPLE_SHOWCASE_ASSETS.filter((s) => s.category === selectedCategory);

  return (
    <PublicLayout>
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <div className="max-w-3xl space-y-3 mb-8">
          <StatusBadge tone="coral">Public 3D Showcase</StatusBadge>
          <h1 className="text-4xl font-extrabold text-ink dark:text-pearl">
            Interactive 3D Gallery
          </h1>
          <p className="text-ink/70 dark:text-pearl/70">
            Explore curated interactive 3D showcase models across furniture, electronics, fashion, vehicles, and mechanical assemblies.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 mb-8">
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

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleSamples.map((sample) => (
            <GlassCard key={sample.id} className="p-4 space-y-3">
              <ModelViewer3D
                sampleShape={sample.presetShape}
                autoRotate
                showGrid={false}
                heightClass="h-60"
              />
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-sm text-ink dark:text-pearl truncate">
                  {sample.title}
                </h3>
                <StatusBadge tone="neutral">Sample Asset</StatusBadge>
              </div>
              <p className="text-xs text-ink/65 dark:text-pearl/65">{sample.description}</p>
            </GlassCard>
          ))}
        </div>
      </section>
    </PublicLayout>
  );
};
