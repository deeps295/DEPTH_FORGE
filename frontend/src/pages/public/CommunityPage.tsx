import React from "react";
import { useNavigate } from "react-router-dom";
import { BookOpen, Compass, Lightbulb, Sparkles } from "lucide-react";
import { PublicLayout } from "../../components/layout/PublicLayout";
import { GlassCard } from "../../components/ui/GlassCard";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { MagneticButton } from "../../components/background/MotionPrimitives";

export const CommunityPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <PublicLayout>
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-14 space-y-10">
        <div className="space-y-3 max-w-3xl">
          <StatusBadge tone="coral">DepthForge Community</StatusBadge>
          <h1 className="text-4xl font-extrabold text-ink dark:text-pearl">
            Built for students, makers, and product builders.
          </h1>
          <p className="text-ink/70 dark:text-pearl/70 text-base leading-relaxed">
            Share tips for capturing clean reference photography, inspect public reconstructions in the Gallery, and export ready-to-print meshes.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: Lightbulb,
              title: "Capture Tips",
              desc: "Use even lighting and clear contrast against a simple background for crisp foreground segmentation and depth recovery.",
            },
            {
              icon: Compass,
              title: "Open Formats",
              desc: "Every generated mesh exports cleanly to GLB, OBJ, and STL so you can continue in Blender, web viewers, or 3D slicers.",
            },
            {
              icon: BookOpen,
              title: "Community Challenges",
              desc: "Publish your favorite reconstructions from your workspace to appear in the DepthForge public gallery.",
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <GlassCard key={card.title} className="p-6 space-y-3">
                <div className="w-10 h-10 rounded-2xl bg-coral/12 text-coral flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-ink dark:text-pearl">{card.title}</h3>
                <p className="text-sm text-ink/70 dark:text-pearl/70 leading-relaxed">
                  {card.desc}
                </p>
              </GlassCard>
            );
          })}
        </div>

        <GlassCard hoverable={false} className="p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div>
            <h2 className="text-xl font-bold text-ink dark:text-pearl flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-coral" /> Ready to publish your first model?
            </h2>
            <p className="text-sm text-ink/65 dark:text-pearl/65 mt-1">
              Open AI Studio to upload an object photo and save it to the public showcase.
            </p>
          </div>
          <MagneticButton variant="coral" onClick={() => navigate("/app/studio")}>
            Open AI Studio
          </MagneticButton>
        </GlassCard>
      </section>
    </PublicLayout>
  );
};
