import React, { useRef, useState } from "react";
import { Calculator, RotateCcw } from "lucide-react";
import { ModelViewer3D } from "../three/ModelViewer3D";
import { StatusBadge } from "../ui/StatusBadge";
import { resolveBackendUrl } from "../../lib/api";
import { calculateEstimatedColourSimilarity } from "../../lib/colorSimilarity";

interface ColourComparisonPanelProps {
  originalImageUrl: string;
  preprocessedImageUrl?: string | null;
  glbUrl: string;
  dominantColors?: string[];
}

export const ColourComparisonPanel: React.FC<ColourComparisonPanelProps> = ({
  originalImageUrl,
  preprocessedImageUrl,
  glbUrl,
  dominantColors = [],
}) => {
  const viewerWrapperRef = useRef<HTMLDivElement | null>(null);
  const [resetTrigger, setResetTrigger] = useState(0);
  const [similarity, setSimilarity] = useState<number | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [calcError, setCalcError] = useState<string | null>(null);

  const handleCalculateSimilarity = async () => {
    setCalculating(true);
    setCalcError(null);
    try {
      const canvas = viewerWrapperRef.current?.querySelector("canvas") || null;
      const sourceForForeground = preprocessedImageUrl || originalImageUrl;
      const result = await calculateEstimatedColourSimilarity(sourceForForeground, canvas);
      if (!result) {
        setSimilarity(null);
        setCalcError(
          "Could not sample sufficient foreground pixels from the current viewport angle. Rotate to a front-facing view and retry."
        );
      } else {
        setSimilarity(result.percent);
      }
    } finally {
      setCalculating(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Side-by-side Visual Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* LEFT: Original Image */}
        <div className="rounded-[20px] border border-ink/10 dark:border-pearl/10 bg-pearl-50/75 dark:bg-ink-900/60 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-ink dark:text-pearl">
              Original Image
            </span>
            <StatusBadge tone="neutral">2D Reference</StatusBadge>
          </div>
          <div className="h-[340px] rounded-2xl bg-pearl-200/70 dark:bg-ink-800/70 flex items-center justify-center overflow-hidden p-3">
            <img
              src={originalImageUrl}
              alt="Original input reference"
              className="max-h-full max-w-full object-contain rounded-xl"
            />
          </div>
          {dominantColors.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[10px] font-semibold text-ink/55 dark:text-pearl/55">
                Original Palette:
              </span>
              {dominantColors.map((hex) => (
                <span
                  key={hex}
                  title={hex}
                  className="w-4 h-4 rounded-full border border-ink/15"
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          )}
        </div>

        {/* RIGHT: Interactive Generated 3D Model */}
        <div className="rounded-[20px] border border-ink/10 dark:border-pearl/10 bg-pearl-50/75 dark:bg-ink-900/60 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-ink dark:text-pearl">
              Generated 3D Model
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setResetTrigger((n) => n + 1)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border border-ink/12 dark:border-pearl/15 text-ink/75 dark:text-pearl/75 hover:border-coral"
              >
                <RotateCcw className="w-3 h-3" /> Front View
              </button>
              <StatusBadge tone="coral">Rotatable 3D</StatusBadge>
            </div>
          </div>

          <div ref={viewerWrapperRef}>
            <ModelViewer3D
              glbUrl={resolveBackendUrl(glbUrl)}
              showGrid={false}
              autoRotate={false}
              materialPreset="studio"
              resetTrigger={resetTrigger}
              heightClass="h-[340px]"
            />
          </div>
          <p className="text-[11px] text-ink/60 dark:text-pearl/60">
            Drag to rotate and compare surface colours against the original image.
          </p>
        </div>
      </div>

      {/* Optional Genuinely Calculated Colour Similarity Indicator */}
      <div className="rounded-2xl border border-ink/10 dark:border-pearl/10 bg-pearl-200/55 dark:bg-ink-800/55 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-ink dark:text-pearl">
              Estimated Colour Similarity:
            </span>
            {similarity !== null ? (
              <StatusBadge tone="coral">{similarity}%</StatusBadge>
            ) : (
              <StatusBadge tone="neutral">Not calculated yet</StatusBadge>
            )}
          </div>
          <p className="text-[11px] text-ink/60 dark:text-pearl/60">
            {calcError
              ? calcError
              : "Compares quantized foreground colour histograms between the input image and the current rendered 3D view (not an overall 3D geometric accuracy score)."}
          </p>
        </div>

        <button
          type="button"
          onClick={handleCalculateSimilarity}
          disabled={calculating}
          className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-ink text-pearl dark:bg-pearl dark:text-ink text-xs font-semibold hover:bg-coral hover:text-pearl transition-colors disabled:opacity-50"
        >
          <Calculator className="w-3.5 h-3.5" />
          {calculating ? "Sampling Canvas..." : "Calculate Colour Similarity"}
        </button>
      </div>
    </div>
  );
};
