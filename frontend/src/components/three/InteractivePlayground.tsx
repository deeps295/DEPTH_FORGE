import React, { useState } from "react";
import { Grid3X3, Layers, Pause, Play, RotateCcw, Box } from "lucide-react";
import { ModelViewer3D, type MaterialPreset } from "./ModelViewer3D";
import { SAMPLE_SHOWCASE_ASSETS } from "../../data/sampleAssets";
import { StatusBadge } from "../ui/StatusBadge";

const MATERIAL_OPTIONS: { id: MaterialPreset; label: string }[] = [
  { id: "studio", label: "Studio PBR" },
  { id: "clay", label: "Clay Matte" },
  { id: "metallic", label: "Brushed Metal" },
  { id: "coral", label: "Coral Accent" },
];

export const InteractivePlayground: React.FC = () => {
  const [selectedAssetId, setSelectedAssetId] = useState(SAMPLE_SHOWCASE_ASSETS[0].id);
  const [wireframe, setWireframe] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [autoRotate, setAutoRotate] = useState(true);
  const [materialPreset, setMaterialPreset] = useState<MaterialPreset>("studio");
  const [resetTrigger, setResetTrigger] = useState(0);

  const activeAsset =
    SAMPLE_SHOWCASE_ASSETS.find((a) => a.id === selectedAssetId) || SAMPLE_SHOWCASE_ASSETS[0];

  return (
    <div className="glass-card rounded-[24px] p-4 sm:p-6">
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Three.js Canvas */}
        <div className="flex-1">
          <ModelViewer3D
            sampleShape={activeAsset.presetShape}
            wireframe={wireframe}
            showGrid={showGrid}
            autoRotate={autoRotate}
            materialPreset={materialPreset}
            resetTrigger={resetTrigger}
            heightClass="h-[380px] sm:h-[440px]"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink/65 dark:text-pearl/65">
            <span>Left-drag to rotate • Scroll to zoom • Right-drag to pan</span>
            <StatusBadge tone="neutral">Sample 3D Reference Geometry</StatusBadge>
          </div>
        </div>

        {/* Inspector Controls */}
        <div className="w-full lg:w-72 flex flex-col justify-between gap-5">
          <div className="space-y-5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-coral">
                Sample Model
              </p>
              <h3 className="text-lg font-bold text-ink dark:text-pearl mt-1">
                {activeAsset.title}
              </h3>
              <p className="text-xs text-ink/65 dark:text-pearl/65 mt-1 leading-relaxed">
                {activeAsset.description}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {SAMPLE_SHOWCASE_ASSETS.slice(0, 4).map((asset) => (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => setSelectedAssetId(asset.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                      asset.id === activeAsset.id
                        ? "bg-ink text-pearl dark:bg-pearl dark:text-ink"
                        : "bg-pearl-200 dark:bg-ink-800 text-ink/75 dark:text-pearl/75 hover:text-coral"
                    }`}
                  >
                    {asset.category}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-ink dark:text-pearl mb-2 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-coral" /> Supported Materials
              </p>
              <div className="grid grid-cols-2 gap-2">
                {MATERIAL_OPTIONS.map((mat) => (
                  <button
                    key={mat.id}
                    type="button"
                    onClick={() => setMaterialPreset(mat.id)}
                    className={`px-3 py-2 rounded-xl text-xs font-medium border transition-colors text-left ${
                      materialPreset === mat.id
                        ? "border-coral bg-coral/10 text-coral font-semibold"
                        : "border-ink/10 dark:border-pearl/10 text-ink/75 dark:text-pearl/75 hover:border-coral/40"
                    }`}
                  >
                    {mat.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-ink dark:text-pearl mb-2">
                Viewport Controls
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setWireframe((w) => !w)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium border transition-colors ${
                    wireframe
                      ? "border-coral bg-coral/10 text-coral"
                      : "border-ink/10 dark:border-pearl/10 text-ink/75 dark:text-pearl/75"
                  }`}
                >
                  <Box className="w-3.5 h-3.5" /> Wireframe
                </button>
                <button
                  type="button"
                  onClick={() => setShowGrid((g) => !g)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium border transition-colors ${
                    showGrid
                      ? "border-coral bg-coral/10 text-coral"
                      : "border-ink/10 dark:border-pearl/10 text-ink/75 dark:text-pearl/75"
                  }`}
                >
                  <Grid3X3 className="w-3.5 h-3.5" /> Floor Grid
                </button>
                <button
                  type="button"
                  onClick={() => setAutoRotate((r) => !r)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium border transition-colors ${
                    autoRotate
                      ? "border-coral bg-coral/10 text-coral"
                      : "border-ink/10 dark:border-pearl/10 text-ink/75 dark:text-pearl/75"
                  }`}
                >
                  {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {autoRotate ? "Pause Spin" : "Auto Spin"}
                </button>
                <button
                  type="button"
                  onClick={() => setResetTrigger((n) => n + 1)}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium border border-ink/10 dark:border-pearl/10 text-ink/75 dark:text-pearl/75 hover:border-coral/40 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset View
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
