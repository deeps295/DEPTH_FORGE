import React, { useRef, useState } from "react";
import {
  Crop,
  Eye,
  Loader2,
  RefreshCw,
  RotateCcw,
  Sliders,
  Trash2,
  Upload,
} from "lucide-react";
import { GlassCard } from "../ui/GlassCard";
import { StatusBadge } from "../ui/StatusBadge";
import { resolveBackendUrl, type CropBox } from "../../lib/api";
import type { EngineInfo, PreprocessResult } from "../../types";

export type QualityPresetId = "draft" | "balanced" | "high";

export const QUALITY_PRESETS: Record<
  QualityPresetId,
  { label: string; gridResolution: number; smoothIterations: number; hint: string }
> = {
  draft: { label: "Fast Draft", gridResolution: 96, smoothIterations: 2, hint: "96×96 grid" },
  balanced: { label: "Balanced", gridResolution: 144, smoothIterations: 4, hint: "144×144 grid" },
  high: { label: "High Detail", gridResolution: 200, smoothIterations: 6, hint: "200×200 grid" },
};

const CROP_PRESETS: { id: string; label: string; box: CropBox }[] = [
  { id: "full", label: "Full Frame", box: { x: 0, y: 0, w: 1, h: 1 } },
  { id: "center", label: "Center 80%", box: { x: 0.1, y: 0.1, w: 0.8, h: 0.8 } },
  { id: "tight", label: "Tight 65%", box: { x: 0.175, y: 0.175, w: 0.65, h: 0.65 } },
];

interface StudioInputPanelProps {
  selectedFile: File | null;
  originalPreviewUrl: string | null;
  preprocessed: PreprocessResult | null;
  preprocessing: boolean;
  onSelectFile: (file: File) => void;
  onRemoveImage: () => void;
  onRunPreprocess: (nextRemoveBg?: boolean, nextCrop?: CropBox | null) => void;
  onResetPreprocessing: () => void;
  title: string;
  onTitleChange: (val: string) => void;
  removeBg: boolean;
  onRemoveBgChange: (val: boolean) => void;
  cropBox: CropBox;
  onCropBoxChange: (box: CropBox) => void;
  qualityPreset: QualityPresetId;
  onQualityPresetChange: (preset: QualityPresetId) => void;
  preserveColors: boolean;
  onPreserveColorsChange: (val: boolean) => void;
  outputFormat: "glb" | "obj" | "stl";
  onOutputFormatChange: (fmt: "glb" | "obj" | "stl") => void;
  depthScale: number;
  onDepthScaleChange: (val: number) => void;
  engine: string;
  onEngineChange: (val: string) => void;
  engines: EngineInfo[];
}

export const StudioInputPanel: React.FC<StudioInputPanelProps> = ({
  selectedFile,
  originalPreviewUrl,
  preprocessed,
  preprocessing,
  onSelectFile,
  onRemoveImage,
  onRunPreprocess,
  onResetPreprocessing,
  title,
  onTitleChange,
  removeBg,
  onRemoveBgChange,
  cropBox,
  onCropBoxChange,
  qualityPreset,
  onQualityPresetChange,
  preserveColors,
  onPreserveColorsChange,
  outputFormat,
  onOutputFormatChange,
  depthScale,
  onDepthScaleChange,
  engine,
  onEngineChange,
  engines,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [compareMode, setCompareMode] = useState<"preview" | "compare">("preview");
  const [cropMenuOpen, setCropMenuOpen] = useState(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) onSelectFile(file);
  };

  const isCropped =
    cropBox.x > 0.001 || cropBox.y > 0.001 || cropBox.w < 0.999 || cropBox.h < 0.999;

  return (
    <GlassCard hoverable={false} className="p-4 sm:p-5 space-y-5 h-full flex flex-col">
      {/* 10.1 Image Input Header */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-coral">
            1. Image Input
          </p>
          <h2 className="text-sm font-bold text-ink dark:text-pearl">
            Upload & Preprocess
          </h2>
        </div>
        <StatusBadge tone="neutral">JPG / PNG • Max 15 MB</StatusBadge>
      </div>

      {/* Hidden shared input for Browse & Replace */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,.jpg,.jpeg,.png"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onSelectFile(f);
          e.target.value = "";
        }}
      />

      {/* Upload Dropzone or Active Preview */}
      {!selectedFile || !originalPreviewUrl ? (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") fileInputRef.current?.click();
          }}
          className="rounded-[20px] border-2 border-dashed border-ink/15 dark:border-pearl/15 hover:border-coral/70 transition-colors p-6 text-center cursor-pointer bg-pearl-50/75 dark:bg-ink-900/60 flex flex-col items-center justify-center gap-2.5 min-h-[210px]"
        >
          <div className="w-11 h-11 rounded-2xl bg-coral/12 text-coral flex items-center justify-center">
            <Upload className="w-5 h-5" />
          </div>
          <p className="text-sm font-bold text-ink dark:text-pearl">
            Drag & drop object photo
          </p>
          <p className="text-xs text-ink/60 dark:text-pearl/60">
            or <span className="text-coral font-semibold underline">browse files</span>
          </p>
          <p className="text-[11px] text-ink/50 dark:text-pearl/50">
            Supports JPG, PNG up to 15 MB
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Preview / Original Comparison */}
          <div className="rounded-[20px] border border-ink/10 dark:border-pearl/10 bg-pearl-200/60 dark:bg-ink-900/70 p-2.5 space-y-2">
            {compareMode === "compare" && preprocessed ? (
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <span className="block text-[10px] font-bold uppercase text-ink/60 dark:text-pearl/60 text-center">
                    Original
                  </span>
                  <img
                    src={originalPreviewUrl}
                    alt="Original upload"
                    className="w-full h-36 object-contain rounded-xl bg-pearl-50 dark:bg-ink-800"
                  />
                </div>
                <div className="space-y-1">
                  <span className="block text-[10px] font-bold uppercase text-coral text-center">
                    Preprocessed
                  </span>
                  <img
                    src={resolveBackendUrl(preprocessed.preprocessed_url)}
                    alt="Preprocessed subject"
                    className="w-full h-36 object-contain rounded-xl bg-pearl-50 dark:bg-ink-800"
                  />
                </div>
              </div>
            ) : (
              <div className="relative">
                <img
                  src={
                    preprocessed
                      ? resolveBackendUrl(preprocessed.preprocessed_url)
                      : originalPreviewUrl
                  }
                  alt="Input object preview"
                  className="w-full h-44 object-contain rounded-xl bg-pearl-50 dark:bg-ink-800"
                  style={
                    !preprocessed && isCropped
                      ? {
                          transform: `scale(${1 / cropBox.w})`,
                          transformOrigin: "center",
                        }
                      : undefined
                  }
                />
                {preprocessing && (
                  <div className="absolute inset-0 rounded-xl bg-ink/40 backdrop-blur-xs flex items-center justify-center text-pearl text-xs font-semibold gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" /> Preprocessing...
                  </div>
                )}
              </div>
            )}

            {/* Image action pills: Replace, Remove, Compare */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border border-ink/12 dark:border-pearl/15 text-ink dark:text-pearl hover:border-coral hover:text-coral transition-colors"
                >
                  <RefreshCw className="w-3 h-3" /> Replace
                </button>
                <button
                  type="button"
                  onClick={onRemoveImage}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border border-ink/12 dark:border-pearl/15 text-ink/75 dark:text-pearl/75 hover:border-coral hover:text-coral transition-colors"
                >
                  <Trash2 className="w-3 h-3" /> Remove
                </button>
              </div>

              {preprocessed && (
                <button
                  type="button"
                  onClick={() =>
                    setCompareMode((m) => (m === "compare" ? "preview" : "compare"))
                  }
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                    compareMode === "compare"
                      ? "bg-coral text-pearl"
                      : "bg-pearl-50 dark:bg-ink-800 text-ink/75 dark:text-pearl/75 hover:text-coral"
                  }`}
                >
                  <Eye className="w-3 h-3" />
                  {compareMode === "compare" ? "Single View" : "Compare Original"}
                </button>
              )}
            </div>
          </div>

          {/* Preprocessing Toolbar: Background removal, Crop, Reset */}
          <div className="rounded-2xl border border-ink/10 dark:border-pearl/10 p-3 space-y-2.5 bg-pearl-50/60 dark:bg-ink-900/50">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink/80 dark:text-pearl/80">
                Background Removal
              </span>
              <input
                type="checkbox"
                checked={removeBg}
                onChange={(e) => {
                  const val = e.target.checked;
                  onRemoveBgChange(val);
                  onRunPreprocess(val, cropBox);
                }}
                className="rounded border-ink/25 text-coral focus:ring-coral"
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setCropMenuOpen((v) => !v)}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                  cropMenuOpen || isCropped
                    ? "border-coral bg-coral/10 text-coral"
                    : "border-ink/12 dark:border-pearl/15 text-ink/75 dark:text-pearl/75"
                }`}
              >
                <Crop className="w-3.5 h-3.5" /> Crop {isCropped ? "(Active)" : ""}
              </button>

              <button
                type="button"
                onClick={onResetPreprocessing}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border border-ink/12 dark:border-pearl/15 text-ink/75 dark:text-pearl/75 hover:border-coral hover:text-coral transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Prep
              </button>
            </div>

            {cropMenuOpen && (
              <div className="pt-2 border-t border-ink/10 dark:border-pearl/10 space-y-2">
                <p className="text-[11px] font-semibold text-ink/70 dark:text-pearl/70">
                  Focus Framing (Original image stays preserved)
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {CROP_PRESETS.map((preset) => {
                    const active =
                      Math.abs(cropBox.w - preset.box.w) < 0.01 &&
                      Math.abs(cropBox.x - preset.box.x) < 0.01;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          onCropBoxChange(preset.box);
                          onRunPreprocess(removeBg, preset.box);
                        }}
                        className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold border transition-colors ${
                          active
                            ? "border-coral bg-coral text-pearl"
                            : "border-ink/10 dark:border-pearl/10 text-ink/75 dark:text-pearl/75"
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 10.2 Generation Settings (only real supported engine capabilities) */}
      <div className="pt-2 border-t border-ink/10 dark:border-pearl/10 space-y-3.5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-coral">
            2. Generation Settings
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-ink/80 dark:text-pearl/80 mb-1">
            Project Name
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder="Untitled 3D Model"
            className="w-full px-3 py-2 rounded-2xl border border-ink/12 dark:border-pearl/15 bg-pearl-50 dark:bg-ink-900 text-xs text-ink dark:text-pearl focus:outline-none focus:ring-2 focus:ring-coral"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-ink/80 dark:text-pearl/80 mb-1.5">
            Quality Preset
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {(Object.keys(QUALITY_PRESETS) as QualityPresetId[]).map((key) => {
              const p = QUALITY_PRESETS[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onQualityPresetChange(key)}
                  className={`p-2 rounded-2xl border text-left transition-colors ${
                    qualityPreset === key
                      ? "border-coral bg-coral/10 text-coral"
                      : "border-ink/10 dark:border-pearl/10 text-ink/75 dark:text-pearl/75 hover:border-coral/40"
                  }`}
                >
                  <span className="block text-[11px] font-bold">{p.label}</span>
                  <span className="block text-[10px] opacity-75">{p.hint}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-ink/80 dark:text-pearl/80 mb-1">
            Reconstruction Engine
          </label>
          <select
            value={engine}
            onChange={(e) => onEngineChange(e.target.value)}
            className="w-full px-3 py-2 rounded-2xl border border-ink/12 dark:border-pearl/15 bg-pearl-50 dark:bg-ink-900 text-xs text-ink dark:text-pearl focus:outline-none focus:ring-2 focus:ring-coral"
          >
            <option value="auto">Auto (Best Available)</option>
            <option value="depth_mesh">DepthForge Depth-to-Mesh (CPU)</option>
            {engines.map((eng) =>
              eng.id === "triposr" ? (
                <option key={eng.id} value="triposr" disabled={!eng.available}>
                  TripoSR ({eng.available ? eng.device.toUpperCase() : "GPU Unavailable"})
                </option>
              ) : null
            )}
          </select>
        </div>

        <label className="flex items-center justify-between text-xs font-semibold text-ink/80 dark:text-pearl/80 cursor-pointer">
          <span>Preserve Original Colours & Vertex Projection</span>
          <input
            type="checkbox"
            checked={preserveColors}
            onChange={(e) => onPreserveColorsChange(e.target.checked)}
            className="rounded border-ink/25 text-coral focus:ring-coral"
          />
        </label>

        <div>
          <div className="flex justify-between text-xs font-semibold text-ink/80 dark:text-pearl/80 mb-1">
            <span className="flex items-center gap-1">
              <Sliders className="w-3.5 h-3.5 text-coral" /> Depth Relief Scale
            </span>
            <span>{depthScale.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0.2}
            max={0.72}
            step={0.04}
            value={depthScale}
            onChange={(e) => onDepthScaleChange(Number(e.target.value))}
            className="w-full accent-[#FF6B6B]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-ink/80 dark:text-pearl/80 mb-1.5">
            Primary Output Format
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {(["glb", "obj", "stl"] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => onOutputFormatChange(fmt)}
                className={`py-1.5 rounded-full text-xs font-bold uppercase border transition-colors ${
                  outputFormat === fmt
                    ? "bg-ink text-pearl border-ink dark:bg-pearl dark:text-ink"
                    : "border-ink/12 dark:border-pearl/15 text-ink/70 dark:text-pearl/70 hover:border-coral"
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>
        </div>
      </div>
    </GlassCard>
  );
};
