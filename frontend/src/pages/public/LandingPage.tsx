import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  Box,
  Boxes,
  Cloud,
  Cpu,
  Download,
  Eye,
  FolderKanban,
  Layers,
  Play,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Upload,
  Users,
} from "lucide-react";
import { PublicLayout } from "../../components/layout/PublicLayout";
import { MagneticButton, RevealOnScroll } from "../../components/background/MotionPrimitives";
import { GlassCard } from "../../components/ui/GlassCard";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { HeroShowcaseScene } from "../../components/three/HeroShowcaseScene";
import { InteractivePlayground } from "../../components/three/InteractivePlayground";
import { ModelViewer3D } from "../../components/three/ModelViewer3D";
import { GALLERY_CATEGORIES, SAMPLE_SHOWCASE_ASSETS } from "../../data/sampleAssets";
import { fetchProjects, resolveBackendUrl } from "../../lib/api";
import type { ProjectItem } from "../../types";

const BENTO_FEATURES = [
  {
    title: "Image-to-3D Generation",
    description: "Convert single JPG or PNG object photos into closed, textured 3D geometry.",
    icon: Box,
    status: "Available",
    span: "md:col-span-2",
  },
  {
    title: "AI Studio",
    description: "Interactive workspace with background removal, depth preview, and mesh tuning.",
    icon: Sparkles,
    status: "Available",
    span: "",
  },
  {
    title: "Interactive 3D Viewer",
    description: "Real-time orbit, zoom, wireframe, floor grid, and PBR material inspection.",
    icon: Eye,
    status: "Available",
    span: "",
  },
  {
    title: "Smart Asset Library",
    description: "Organize reconstructions by category, search projects, and inspect mesh stats.",
    icon: Boxes,
    status: "Available",
    span: "",
  },
  {
    title: "Multi-format Export",
    description: "Download meshes in GLB, OBJ, and 3D-printing-ready STL formats.",
    icon: Download,
    status: "Available",
    span: "",
  },
  {
    title: "Project Workspace",
    description: "Save revisions, inspect vertex/face counts, and manage visibility.",
    icon: FolderKanban,
    status: "Available",
    span: "",
  },
  {
    title: "Cloud Storage",
    description: "Secure personal cloud library for your uploaded images and 3D models.",
    icon: Cloud,
    status: "Available",
    span: "",
  },
  {
    title: "AR Preview",
    description: "Instant mobile WebXR / USDZ spatial placement in your physical room.",
    icon: Smartphone,
    status: "Upcoming",
    span: "",
  },
  {
    title: "Collaboration",
    description: "Shared team workspaces, live model annotations, and review links.",
    icon: Users,
    status: "Upcoming",
    span: "md:col-span-2",
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: "STEP 01",
    title: "Upload Image",
    description: "Upload an ordinary JPG or PNG image of an object from any device.",
    icon: Upload,
  },
  {
    step: "STEP 02",
    title: "AI Understanding",
    description: "Preprocess the image, isolate the subject, and estimate spatial depth cues.",
    icon: Cpu,
  },
  {
    step: "STEP 03",
    title: "3D Reconstruction",
    description: "Generate a watertight 3D mesh with original visible colors preserved.",
    icon: Layers,
  },
  {
    step: "STEP 04",
    title: "Explore and Export",
    description: "Inspect every angle in interactive 3D, save to your workspace, and export GLB, OBJ, or STL.",
    icon: Download,
  },
];

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();
  const [publicProjects, setPublicProjects] = useState<ProjectItem[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [showDemoModal, setShowDemoModal] = useState(false);

  useEffect(() => {
    fetchProjects(undefined, true)
      .then((items) => setPublicProjects(items))
      .catch(() => setPublicProjects([]));
  }, []);

  useEffect(() => {
    if (location.hash === "#how-it-works") {
      const timer = window.setTimeout(() => {
        document.getElementById("how-it-works")?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 60);
      return () => window.clearTimeout(timer);
    }
  }, [location.hash]);

  const categories = GALLERY_CATEGORIES;

  const filteredSamples =
    activeCategory === "All"
      ? SAMPLE_SHOWCASE_ASSETS
      : SAMPLE_SHOWCASE_ASSETS.filter((item) => item.category === activeCategory);

  return (
    <PublicLayout>
      {/* 7.2 HERO SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-16 sm:pt-12 sm:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* LEFT SIDE */}
          <motion.div
            initial={prefersReducedMotion ? undefined : { opacity: 0, y: 18 }}
            animate={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5 space-y-6"
          >
            <StatusBadge tone="coral">
              <Sparkles className="w-3.5 h-3.5" />
              AI-POWERED CREATIVE PLATFORM
            </StatusBadge>

            <h1 className="text-4xl sm:text-5xl lg:text-[3.15rem] font-extrabold tracking-tight text-ink dark:text-pearl leading-[1.06]">
              Turn Images Into{" "}
              <span className="text-coral block sm:inline">New Dimensions.</span>
            </h1>

            <p className="text-base sm:text-lg text-ink/72 dark:text-pearl/72 leading-relaxed max-w-xl">
              Transform ordinary images into immersive 3D creations. Upload an image, generate a model, explore every angle and bring your ideas to life.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <MagneticButton
                variant="coral"
                size="lg"
                onClick={() => navigate("/app/studio")}
              >
                Get Started
                <ArrowRight className="w-4 h-4" />
              </MagneticButton>
              <MagneticButton
                variant="ghost"
                size="lg"
                onClick={() => setShowDemoModal(true)}
              >
                <Play className="w-4 h-4 text-coral" />
                Watch Demo
              </MagneticButton>
            </div>

            <div className="pt-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                "AI-Powered 3D Generation",
                "Interactive 3D Preview",
                "Multiple Export Formats",
              ].map((capability) => (
                <div
                  key={capability}
                  className="glass-panel rounded-2xl px-3.5 py-2.5 flex items-center gap-2 text-xs font-semibold text-ink/85 dark:text-pearl/85"
                >
                  <span className="w-2 h-2 rounded-full bg-coral shrink-0" />
                  <span>{capability}</span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* RIGHT SIDE */}
          <motion.div
            initial={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.97 }}
            animate={prefersReducedMotion ? undefined : { opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.1 }}
            className="lg:col-span-7 flex flex-col-reverse sm:flex-row items-center gap-4 lg:gap-5"
          >
            {/* Conversion Pipeline Card — positioned cleanly aside from the 3D scene */}
            <div className="w-full sm:w-[205px] shrink-0 glass-card rounded-[20px] p-3.5 shadow-glass">
              <div className="flex flex-col gap-1.5 text-[11px] font-bold tracking-wider text-ink dark:text-pearl">
                <div className="flex items-center justify-between bg-pearl-200/80 dark:bg-ink-800 px-2.5 py-1.5 rounded-xl">
                  <span>ORIGINAL IMAGE</span>
                  <span className="text-coral">2D</span>
                </div>
                <div className="flex justify-center text-coral">
                  <ArrowDown className="w-3.5 h-3.5" />
                </div>
                <div className="flex items-center justify-between bg-pearl-200/80 dark:bg-ink-800 px-2.5 py-1.5 rounded-xl">
                  <span>AI PROCESSING</span>
                  <span className="text-coral">DEPTH</span>
                </div>
                <div className="flex justify-center text-coral">
                  <ArrowDown className="w-3.5 h-3.5" />
                </div>
                <div className="flex items-center justify-between bg-ink text-pearl dark:bg-pearl dark:text-ink px-2.5 py-1.5 rounded-xl">
                  <span>3D MODEL</span>
                  <span className="text-coral">GLB</span>
                </div>
              </div>
              <p className="font-handwriting text-lg text-coral mt-2 text-center">
                Same Image. A New Dimension.
              </p>
            </div>

            <div className="flex-1 min-w-0 w-full">
              <HeroShowcaseScene />
            </div>
          </motion.div>
        </div>

        {/* Scroll Indicator */}
        <div className="mt-12 flex justify-center">
          <a
            href="#how-it-works"
            className="inline-flex items-center gap-2 text-xs font-medium text-ink/55 dark:text-pearl/55 hover:text-coral transition-colors"
          >
            <span>Scroll to explore</span>
            <ArrowDown className="w-3.5 h-3.5 animate-bounce" />
          </a>
        </div>
      </section>

      {/* 7.3 TECHNOLOGY AND TRUST */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <RevealOnScroll>
          <GlassCard hoverable={false} className="p-8 sm:p-10 text-center">
            <StatusBadge tone="navy" className="mb-4">
              <ShieldCheck className="w-3.5 h-3.5 text-coral" />
              CREATIVE 3D PIPELINE
            </StatusBadge>
            <h2 className="text-2xl sm:text-3xl font-bold text-ink dark:text-pearl">
              Built for the Next Generation of Creators.
            </h2>
            <p className="mt-3 text-sm sm:text-base text-ink/70 dark:text-pearl/70 max-w-2xl mx-auto leading-relaxed">
              DepthForge pairs automated background segmentation, spatial depth reconstruction, and 3D mesh export with an intuitive viewer — empowering students, product designers, and makers to turn real photos into inspectable 3D assets.
            </p>
          </GlassCard>
        </RevealOnScroll>
      </section>

      {/* 7.4 FEATURES BENTO GRID */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <RevealOnScroll className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-coral">
              Platform Capabilities
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-ink dark:text-pearl mt-1">
              Everything required from upload to 3D export.
            </h2>
          </div>
          <Link
            to="/features"
            className="text-sm font-semibold text-coral hover:underline inline-flex items-center gap-1"
          >
            Explore all features <ArrowRight className="w-4 h-4" />
          </Link>
        </RevealOnScroll>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {BENTO_FEATURES.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <RevealOnScroll key={feat.title} delay={idx * 0.04} className={feat.span}>
                <GlassCard className="p-6 h-full flex flex-col justify-between gap-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-coral/12 text-coral flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <StatusBadge tone={feat.status === "Upcoming" ? "neutral" : "coral"}>
                      {feat.status === "Upcoming" ? "Upcoming Capability" : feat.status}
                    </StatusBadge>
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-ink dark:text-pearl">
                      {feat.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-ink/68 dark:text-pearl/68 leading-relaxed">
                      {feat.description}
                    </p>
                  </div>
                </GlassCard>
              </RevealOnScroll>
            );
          })}
        </div>
      </section>

      {/* 7.5 HOW IT WORKS */}
      <section id="how-it-works" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 scroll-mt-24">
        <RevealOnScroll className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs font-semibold uppercase tracking-wider text-coral">
            How It Works
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold text-ink dark:text-pearl mt-1">
            Four clear steps from photo to 3D geometry.
          </h2>
        </RevealOnScroll>

        <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Connecting line on desktop */}
          <div
            className="hidden lg:block absolute top-12 left-[12%] right-[12%] h-px bg-gradient-to-r from-ink/15 via-coral/50 to-ink/15 -z-10"
            aria-hidden="true"
          />
          {HOW_IT_WORKS_STEPS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <RevealOnScroll key={item.step} delay={idx * 0.08}>
                <GlassCard className="p-6 h-full">
                  <div className="flex items-center justify-between mb-5">
                    <div className="w-11 h-11 rounded-2xl bg-ink text-pearl dark:bg-pearl dark:text-ink flex items-center justify-center shadow-soft">
                      <Icon className="w-5 h-5 text-coral" />
                    </div>
                    <span className="text-[11px] font-bold tracking-wider text-coral">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-ink dark:text-pearl">{item.title}</h3>
                  <p className="mt-2 text-sm text-ink/68 dark:text-pearl/68 leading-relaxed">
                    {item.description}
                  </p>
                </GlassCard>
              </RevealOnScroll>
            );
          })}
        </div>
      </section>

      {/* 7.6 SHOWCASE SECTION */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <RevealOnScroll className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-coral">
              Showcase
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-ink dark:text-pearl mt-1">
              Explore sample assets & generated models.
            </h2>
          </div>
          <Link
            to="/gallery"
            className="text-sm font-semibold text-coral hover:underline inline-flex items-center gap-1"
          >
            Open full gallery <ArrowRight className="w-4 h-4" />
          </Link>
        </RevealOnScroll>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-2 mb-8">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                activeCategory === cat
                  ? "bg-coral text-pearl shadow-coral"
                  : "glass-panel text-ink/75 dark:text-pearl/75 hover:text-coral"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Actual User-Generated Public Outputs (if any exist in backend) */}
          {publicProjects
            .filter((p) => activeCategory === "All" || p.category === activeCategory)
            .slice(0, 3)
            .map((project) => (
              <GlassCard key={project.id} className="p-4 flex flex-col gap-3">
                <ModelViewer3D
                  glbUrl={resolveBackendUrl(project.glb_url)}
                  showGrid={false}
                  autoRotate
                  heightClass="h-56"
                />
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-ink dark:text-pearl truncate">
                    {project.title}
                  </h3>
                  <StatusBadge tone="coral">Generated Output</StatusBadge>
                </div>
                <p className="text-xs text-ink/65 dark:text-pearl/65">
                  {project.vertex_count.toLocaleString()} vertices • {project.engine_used}
                </p>
              </GlassCard>
            ))}

          {/* Clearly labeled Built-in Sample Reference Assets */}
          {filteredSamples.map((sample) => (
            <GlassCard key={sample.id} className="p-4 flex flex-col gap-3">
              <ModelViewer3D
                sampleShape={sample.presetShape}
                showGrid={false}
                autoRotate
                heightClass="h-56"
              />
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-ink dark:text-pearl truncate">
                  {sample.title}
                </h3>
                <StatusBadge tone="neutral">Sample Asset</StatusBadge>
              </div>
              <p className="text-xs text-ink/65 dark:text-pearl/65 line-clamp-2">
                {sample.category} — {sample.description}
              </p>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* 7.7 INTERACTIVE 3D PLAYGROUND */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <RevealOnScroll className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-coral">
            Interactive 3D Playground
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold text-ink dark:text-pearl mt-1">
            Inspect geometry, wireframe, and materials live.
          </h2>
        </RevealOnScroll>
        <InteractivePlayground />
      </section>

      {/* 7.8 FINAL CTA */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-16 pb-24">
        <RevealOnScroll>
          <div className="rounded-[24px] bg-ink text-pearl p-10 sm:p-14 text-center shadow-glass relative overflow-hidden">
            <div
              className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-coral/20 blur-3xl pointer-events-none"
              aria-hidden="true"
            />
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Your Ideas Deserve a Third Dimension.
            </h2>
            <p className="mt-3 text-pearl/75 text-base max-w-lg mx-auto">
              Start creating your first 3D model with DepthForge.
            </p>
            <div className="mt-7 flex justify-center">
              <MagneticButton
                variant="coral"
                size="lg"
                onClick={() => navigate("/app/studio")}
              >
                Start Creating
                <ArrowRight className="w-4 h-4" />
              </MagneticButton>
            </div>
          </div>
        </RevealOnScroll>
      </section>

      {/* Interactive Demo Overview Modal */}
      {showDemoModal && (
        <div className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-card rounded-[24px] max-w-2xl w-full p-6 sm:p-8 shadow-glass">
            <div className="flex items-center justify-between mb-4">
              <div>
                <StatusBadge tone="coral">Interactive Walkthrough</StatusBadge>
                <h3 className="text-xl font-bold text-ink dark:text-pearl mt-2">
                  DepthForge AI Studio Pipeline
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowDemoModal(false)}
                className="px-3 py-1.5 rounded-full text-xs font-semibold border border-ink/15 dark:border-pearl/15 text-ink dark:text-pearl hover:border-coral"
              >
                Close
              </button>
            </div>
            <ol className="space-y-3 text-sm text-ink/80 dark:text-pearl/80">
              <li className="p-3 rounded-2xl bg-pearl-200/70 dark:bg-ink-800/70">
                <strong>1. Upload & Prepare:</strong> Drop any JPG/PNG object image. DepthForge removes the background and centers the subject.
              </li>
              <li className="p-3 rounded-2xl bg-pearl-200/70 dark:bg-ink-800/70">
                <strong>2. Depth & Mesh Synthesis:</strong> DepthForge estimates spatial depth and builds a solid, colour-preserved 3D mesh.
              </li>
              <li className="p-3 rounded-2xl bg-pearl-200/70 dark:bg-ink-800/70">
                <strong>3. Inspect & Export:</strong> Orbit your 3D model interactively and download GLB, OBJ, or STL.
              </li>
            </ol>
            <div className="mt-6 flex justify-end gap-3">
              <MagneticButton
                variant="coral"
                onClick={() => {
                  setShowDemoModal(false);
                  navigate("/app/studio");
                }}
              >
                Launch AI Studio
                <ArrowRight className="w-4 h-4" />
              </MagneticButton>
            </div>
          </div>
        </div>
      )}
    </PublicLayout>
  );
};
