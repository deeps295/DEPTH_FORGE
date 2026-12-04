import React from "react";
import { PublicLayout } from "../../components/layout/PublicLayout";
import { GlassCard } from "../../components/ui/GlassCard";
import { StatusBadge } from "../../components/ui/StatusBadge";

export const AboutPage: React.FC = () => {
  return (
    <PublicLayout>
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-14 space-y-8">
        <div className="space-y-3">
          <StatusBadge tone="coral">About DepthForge</StatusBadge>
          <h1 className="text-4xl font-extrabold text-ink dark:text-pearl">
            Transform Images Into Dimensions.
          </h1>
          <p className="text-base sm:text-lg text-ink/70 dark:text-pearl/70 leading-relaxed">
            DepthForge was created to remove the steep learning curve of traditional 3D modeling software for students, designers, product developers, and small businesses.
          </p>
        </div>

        <GlassCard hoverable={false} className="p-8 space-y-4">
          <h2 className="text-xl font-bold text-ink dark:text-pearl">Our Architecture Philosophy</h2>
          <p className="text-sm text-ink/75 dark:text-pearl/75 leading-relaxed">
            We separate a responsive React + Three.js creative interface from a dedicated Python FastAPI reconstruction engine. Every upload undergoes real foreground segmentation, depth estimation, and watertight Trimesh conversion into industry-standard GLB, OBJ, and STL files.
          </p>
          <p className="text-sm text-ink/75 dark:text-pearl/75 leading-relaxed">
            When GPU hardware and TripoSR weights are available, DepthForge routes reconstruction through TripoSR; on CPU-only environments, it transparently runs DepthForge’s Depth-to-Mesh reconstruction pipeline without fabricating outputs.
          </p>
        </GlassCard>
      </section>
    </PublicLayout>
  );
};
