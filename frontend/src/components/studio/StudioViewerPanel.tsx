import React, { useRef, useState } from "react";
import {
  Box,
  Eye,
  Grid3X3,
  Layers,
  Loader2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Upload,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { GlassCard } from "../ui/GlassCard";
import { StatusBadge } from "../ui/StatusBadge";
import { ModelViewer3D, type MaterialPreset } from "../three/ModelViewer3D";
import { ColourComparisonPanel } from "./ColourComparisonPanel";
import { resolveBackendUrl } from "../../lib/api";
import type { GenerationResult } from "../../types";

interface StudioViewerPanelProps {
  hasImage: boolean;
  originalPreviewUrl: string | null;
  generating: boolean;
  stageText: string;
  result: GenerationResult | null;
}

export const StudioViewerPanel: React.FC<StudioViewerPanelProps> = ({
  hasImage,
  originalPreviewUrl,
  generating,
  stageText,
  result,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [viewTab, setViewTab] = useState<"3d" | "compare" | "stages">("3d");
  const [wireframe, setWireframe] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [autoRotate, setAutoRotate] = useState(true);
  const [texturedView, setTexturedView] = useState(true);
  const [resetTrigger, setResetTrigger] = useState(0);
  const [zoomStep, setZoomStep] = useState({ seq: 0, factor: 1 });
  const [isFullscreen, setIsFullscreen] = useState(false);

  const activePreset: MaterialPreset = texturedView ? "studio" : "clay";

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      await containerRef.current.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  return (
    <div ref={containerRef} className="h-full">
      <GlassCard
        hoverable={false}
        className="p-4 sm:p-5 h-full flex flex-col justify-between gap-4"
      >
        {/* Top Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setViewTab("3d")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                viewTab === "3d"
                  ? "bg-coral text-pearl shadow-coral"
                  : "bg-pearl-200 dark:bg-ink-800 text-ink/75 dark:text-pearl/75"
              }`}
            >
              3D Viewport
            </button>
            <button
              type="button"
              onClick={() => setViewTab("compare")}
              disabled={!result}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors disabled:opacity-45 ${
                viewTab === "compare"
                  ? "bg-coral text-pearl shadow-coral"
                  : "bg-pearl-200 dark:bg-ink-800 text-ink/75 dark:text-pearl/75"
              }`}
            >
              Colour Comparison
            </button>
            <button
              type="button"
              onClick={() => setViewTab("stages")}
              disabled={!result}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors disabled:opacity-45 ${
                viewTab === "stages"
                  ? "bg-coral text-pearl shadow-coral"
                  : "bg-pearl-200 dark:bg-ink-800 text-ink/75 dark:text-pearl/75"
              }`}
            >
              2D → Depth Stages
            </button>
          </div>

          {viewTab === "3d" && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAutoRotate((r) => !r)}
                title="Toggle Auto-Rotate"
                className={`px-2.5 py-1.5 rounded-full text-[11px] font-semibold border transition-colors ${
                  autoRotate
                    ? "border-coral bg-coral/10 text-coral"
                    : "border-ink/12 dark:border-pearl/15 text-ink/75 dark:text-pearl/75"
                }`}
              >
                {autoRotate ? (
                  <Pause className="w-3.5 h-3.5 inline mr-1" />
                ) : (
                  <Play className="w-3.5 h-3.5 inline mr-1" />
                )}
                Rotate
              </button>

              <button
                type="button"
                onClick={() => setZoomStep((z) => ({ seq: z.seq + 1, factor: 0.82 }))}
                title="Zoom In"
                disabled={!result}
                className="p-1.5 rounded-full border border-ink/12 dark:border-pearl/15 text-ink/75 dark:text-pearl/75 hover:border-coral disabled:opacity-40"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setZoomStep((z) => ({ seq: z.seq + 1, factor: 1.2 }))}
                title="Zoom Out"
                disabled={!result}
                className="p-1.5 rounded-full border border-ink/12 dark:border-pearl/15 text-ink/75 dark:text-pearl/75 hover:border-coral disabled:opacity-40"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setResetTrigger((n) => n + 1)}
                title="Reset Camera"
                disabled={!result}
                className="px-2.5 py-1.5 rounded-full text-[11px] font-semibold border border-ink/12 dark:border-pearl/15 text-ink/75 dark:text-pearl/75 hover:border-coral disabled:opacity-40"
              >
                <RotateCcw className="w-3.5 h-3.5 inline mr-1" />
                Reset
              </button>

              <button
                type="button"
                onClick={() => setShowGrid((g) => !g)}
                className={`px-2.5 py-1.5 rounded-full text-[11px] font-semibold border transition-colors ${
                  showGrid
                    ? "border-coral bg-coral/10 text-coral"
                    : "border-ink/12 dark:border-pearl/15 text-ink/75 dark:text-pearl/75"
                }`}
              >
                <Grid3X3 className="w-3.5 h-3.5 inline mr-1" />
                Grid
              </button>

              <button
                type="button"
                onClick={() => setWireframe((w) => !w)}
                className={`px-2.5 py-1.5 rounded-full text-[11px] font-semibold border transition-colors ${
                  wireframe
                    ? "border-coral bg-coral/10 text-coral"
                    : "border-ink/12 dark:border-pearl/15 text-ink/75 dark:text-pearl/75"
                }`}
              >
                <Box className="w-3.5 h-3.5 inline mr-1" />
                Wireframe
              </button>

              <button
                type="button"
                onClick={() => setTexturedView((t) => !t)}
                className={`px-2.5 py-1.5 rounded-full text-[11px] font-semibold border transition-colors ${
                  texturedView
                    ? "border-coral bg-coral/10 text-coral"
                    : "border-ink/12 dark:border-pearl/15 text-ink/75 dark:text-pearl/75"
                }`}
              >
                <Eye className="w-3.5 h-3.5 inline mr-1" />
                {texturedView ? "Textured View" : "Clay View"}
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                title="Toggle Fullscreen"
                className="p-1.5 rounded-full border border-ink/12 dark:border-pearl/15 text-ink/75 dark:text-pearl/75 hover:border-coral"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          )}
        </div>

        {/* Main 3D Canvas or Empty / Loading State */}
        <div className="flex-1 min-h-[460px] flex flex-col">
          {generating ? (
            <div className="flex-1 rounded-[22px] border border-ink/10 dark:border-pearl/10 bg-pearl-200/50 dark:bg-ink-900/60 flex flex-col items-center justify-center text-center p-8 gap-3">
              <Loader2 className="w-10 h-10 text-coral animate-spin" />
              <p className="text-base font-bold text-ink dark:text-pearl">
                Reconstructing 3D Geometry...
              </p>
              <p className="text-xs text-ink/65 dark:text-pearl/65 max-w-sm">
                {stageText || "Running foreground segmentation, depth estimation, and Trimesh export."}
              </p>
            </div>
          ) : viewTab === "compare" && result ? (
            <ColourComparisonPanel
              originalImageUrl={
                result.original_url
                  ? resolveBackendUrl(result.original_url)
                  : originalPreviewUrl || ""
              }
              preprocessedImageUrl={
                result.preprocessed_url ? resolveBackendUrl(result.preprocessed_url) : null
              }
              glbUrl={result.glb_url}
              dominantColors={result.dominant_colors}
            />
          ) : viewTab === "stages" && result ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 my-auto">
              {[
                { label: "Original Upload", url: result.original_url },
                { label: "Preprocessed Foreground", url: result.preprocessed_url },
                { label: "Estimated Depth Field", url: result.depth_map_url },
              ].map((stage) => (
                <div
                  key={stage.label}
                  className="rounded-2xl border border-ink/10 dark:border-pearl/10 p-3 bg-pearl-50 dark:bg-ink-900 space-y-2"
                >
                  <p className="text-xs font-bold text-ink dark:text-pearl">{stage.label}</p>
                  <img
                    src={resolveBackendUrl(stage.url)}
                    alt={stage.label}
                    className="w-full h-64 object-contain rounded-xl bg-pearl-200/60 dark:bg-ink-800/60"
                  />
                </div>
              ))}
            </div>
          ) : result ? (
            <ModelViewer3D
              glbUrl={resolveBackendUrl(result.glb_url)}
              wireframe={wireframe}
              showGrid={showGrid}
              autoRotate={autoRotate}
              materialPreset={activePreset}
              resetTrigger={resetTrigger}
              zoomStep={zoomStep}
              heightClass={isFullscreen ? "h-[calc(100vh-140px)]" : "h-[480px]"}
            />
          ) : (
            <div className="flex-1 rounded-[22px] border border-dashed border-ink/15 dark:border-pearl/15 bg-gradient-to-b from-pearl-50/80 to-pearl-200/60 dark:from-ink-900/70 dark:to-ink-950/70 flex flex-col items-center justify-center text-center p-8 gap-3">
              <div className="w-14 h-14 rounded-2xl bg-ink text-pearl dark:bg-pearl dark:text-ink flex items-center justify-center shadow-soft">
                {hasImage ? (
                  <Layers className="w-7 h-7 text-coral" />
                ) : (
                  <Upload className="w-7 h-7 text-coral" />
                )}
              </div>
              <StatusBadge tone={hasImage ? "coral" : "neutral"}>
                {hasImage ? "Image Ready" : "Waiting for Input"}
              </StatusBadge>
              <h3 className="text-lg font-bold text-ink dark:text-pearl">
                {hasImage
                  ? "Click Generate 3D Model below to build your mesh"
                  : "Upload a JPG or PNG image in the left panel"}
              </h3>
              <p className="text-xs text-ink/65 dark:text-pearl/65 max-w-md leading-relaxed">
                {hasImage
                  ? "Your uploaded object will be segmented, reconstructed into a watertight 3D mesh with original colours preserved, and loaded directly into this Three.js viewport."
                  : "DepthForge preserves your original upload while preparing a clean foreground mask and spatial depth reconstruction."}
              </p>
            </div>
          )}
        </div>

        {/* Footer Hint */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink/60 dark:text-pearl/60">
          <span>Drag to orbit • Scroll to zoom • Right-drag to pan</span>
          {result && (
            <span>
              Active Mode: <strong>{texturedView ? "Textured / Original Colours" : "Clay Matte"}</strong>
            </span>
          )}
        </div>
      </GlassCard>
    </div>
  );
};
