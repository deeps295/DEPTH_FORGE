import React from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Box,
  Cloud,
  Cpu,
  Download,
  Eye,
  FolderKanban,
  Layers,
  Smartphone,
  Sparkles,
  Users,
} from "lucide-react";
import { PublicLayout } from "../../components/layout/PublicLayout";
import { GlassCard } from "../../components/ui/GlassCard";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { MagneticButton, RevealOnScroll } from "../../components/background/MotionPrimitives";

const FEATURE_LIST = [
  {
    icon: Box,
    title: "Image-to-3D Reconstruction",
    status: "Live",
    summary: "Single-image 3D mesh generation preserving subject silhouette and visible surface colors.",
  },
  {
    icon: Cpu,
    title: "Automatic Subject Isolation",
    status: "Live",
    summary: "Cleanly isolates foreground objects from room or studio backgrounds before 3D mesh generation.",
  },
  {
    icon: Sparkles,
    title: "AI Studio Controls",
    status: "Live",
    summary: "Adjust mesh detail presets, depth relief scale, background removal, and inspect 3D structure.",
  },
  {
    icon: Eye,
    title: "Interactive 3D Viewport",
    status: "Live",
    summary: "Orbit, zoom, toggle wireframe and floor grid, and compare original colours right in your browser.",
  },
  {
    icon: Download,
    title: "GLB, OBJ & STL Export",
    status: "Live",
    summary: "Download textured GLB assets, standard OBJ meshes, and 3D-printing-ready STL files.",
  },
  {
    icon: FolderKanban,
    title: "Workspace & History",
    status: "Live",
    summary: "Save generated models as projects, track run history, and reopen or export anytime.",
  },
  {
    icon: Cloud,
    title: "Private Cloud Storage",
    status: "Live",
    summary: "Secure per-user workspaces, project isolation, and private download links.",
  },
  {
    icon: Layers,
    title: "TripoSR Neural Engine",
    status: "Optional GPU",
    summary: "Dedicated GPU neural reconstruction support when connected to an accelerated GPU server.",
  },
  {
    icon: Smartphone,
    title: "AR Spatial Preview",
    status: "Upcoming",
    summary: "View reconstructed objects in augmented reality via mobile spatial formats.",
  },
  {
    icon: Users,
    title: "Team Collaboration",
    status: "Upcoming",
    summary: "Shared team folders, inline 3D comments, and review links.",
  },
];

export const FeaturesPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <PublicLayout>
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <RevealOnScroll className="max-w-3xl space-y-4">
          <StatusBadge tone="coral">DepthForge Capabilities</StatusBadge>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-ink dark:text-pearl tracking-tight">
            Built to turn everyday images into usable <span className="text-coral">3D assets.</span>
          </h1>
          <p className="text-base sm:text-lg text-ink/70 dark:text-pearl/70 leading-relaxed">
            Explore the 3D creation workflow, interactive inspection tools, and export formats built right into your workspace.
          </p>
        </RevealOnScroll>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-12">
          {FEATURE_LIST.map((item, idx) => {
            const Icon = item.icon;
            return (
              <RevealOnScroll key={item.title} delay={idx * 0.04}>
                <GlassCard className="p-6 h-full flex flex-col justify-between gap-4">
                  <div className="flex items-start justify-between">
                    <div className="w-11 h-11 rounded-2xl bg-coral/12 text-coral flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <StatusBadge tone={item.status === "Upcoming" ? "neutral" : "coral"}>
                      {item.status}
                    </StatusBadge>
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-ink dark:text-pearl">{item.title}</h3>
                    <p className="mt-2 text-sm text-ink/70 dark:text-pearl/70 leading-relaxed">
                      {item.summary}
                    </p>
                  </div>
                </GlassCard>
              </RevealOnScroll>
            );
          })}
        </div>

        <div className="mt-14 flex justify-center">
          <MagneticButton variant="coral" size="lg" onClick={() => navigate("/app/studio")}>
            Try AI Studio Now <ArrowRight className="w-4 h-4" />
          </MagneticButton>
        </div>
      </section>
    </PublicLayout>
  );
};
