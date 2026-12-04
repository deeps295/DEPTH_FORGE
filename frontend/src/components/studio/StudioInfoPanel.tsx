import React from "react";
import { CheckCircle2, Image as ImageIcon } from "lucide-react";
import { GlassCard } from "../ui/GlassCard";
import { StatusBadge } from "../ui/StatusBadge";
import { resolveBackendUrl } from "../../lib/api";
import type { GenerationResult, PreprocessResult } from "../../types";

const CATEGORIES = [
  "Product Prototype",
  "Electronics",
  "Furniture",
  "Fashion",
  "Household products",
  "Vehicles",
  "Mechanical objects",
  "Sculptures",
];

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface StudioInfoPanelProps {
  title: string;
  statusLabel: string;
  originalPreviewUrl: string | null;
  preprocessed: PreprocessResult | null;
  result: GenerationResult | null;
  outputFormat: "glb" | "obj" | "stl";
  category: string;
  onCategoryChange: (val: string) => void;
  description: string;
  onDescriptionChange: (val: string) => void;
  isPublic: boolean;
  onIsPublicChange: (val: boolean) => void;
  savedProjectId: string | null;
}

export const StudioInfoPanel: React.FC<StudioInfoPanelProps> = ({
  title,
  statusLabel,
  originalPreviewUrl,
  preprocessed: _preprocessed,
  result,
  outputFormat,
  category,
  onCategoryChange,
  description,
  onDescriptionChange,
  isPublic,
  onIsPublicChange,
  savedProjectId,
}) => {
  const activeFormat = result?.primary_format || outputFormat;
  const activeFileSize = result?.stats?.file_sizes_bytes?.[activeFormat];

  return (
    <GlassCard hoverable={false} className="p-4 sm:p-5 space-y-4 h-full flex flex-col justify-between">
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-coral">
              3. Model Information
            </p>
            <h2 className="text-sm font-bold text-ink dark:text-pearl truncate max-w-[170px]">
              {title || "Untitled Model"}
            </h2>
          </div>
          <StatusBadge tone={result ? "coral" : "neutral"}>{statusLabel}</StatusBadge>
        </div>

        {/* Original Image Thumbnail */}
        <div className="rounded-2xl border border-ink/10 dark:border-pearl/10 p-2.5 bg-pearl-50/70 dark:bg-ink-900/60 flex items-center gap-3">
          {result?.original_url || originalPreviewUrl ? (
            <img
              src={result?.original_url ? resolveBackendUrl(result.original_url) : originalPreviewUrl!}
              alt="Original thumbnail"
              className="w-14 h-14 rounded-xl object-contain bg-pearl-200/70 dark:bg-ink-800 shrink-0"
            />
          ) : (
            <div className="w-14 h-14 rounded-xl bg-pearl-200/70 dark:bg-ink-800 flex items-center justify-center shrink-0">
              <ImageIcon className="w-5 h-5 text-ink/40 dark:text-pearl/40" />
            </div>
          )}
          <div className="min-w-0">
            <p className="text-xs font-bold text-ink dark:text-pearl">Reference Image</p>
            <p className="text-[11px] text-ink/60 dark:text-pearl/60 truncate">
              {result ? "Ready for 3D inspection" : originalPreviewUrl ? "Image loaded" : "No image selected"}
            </p>
          </div>
        </div>

        {/* Geometry & Export Metadata */}
        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="p-2.5 rounded-xl bg-pearl-200/65 dark:bg-ink-800/65">
            <span className="text-[10px] text-ink/55 dark:text-pearl/55 block">Dimensions</span>
            <strong className="text-ink dark:text-pearl text-[11px]">
              {result
                ? `${result.stats.dimensions.width} × ${result.stats.dimensions.height} × ${result.stats.dimensions.depth}`
                : "—"}
            </strong>
          </div>
          <div className="p-2.5 rounded-xl bg-pearl-200/65 dark:bg-ink-800/65">
            <span className="text-[10px] text-ink/55 dark:text-pearl/55 block">Vertex Count</span>
            <strong className="text-ink dark:text-pearl">
              {result ? result.stats.vertex_count.toLocaleString() : "—"}
            </strong>
          </div>
          <div className="p-2.5 rounded-xl bg-pearl-200/65 dark:bg-ink-800/65">
            <span className="text-[10px] text-ink/55 dark:text-pearl/55 block">Faces / Triangles</span>
            <strong className="text-ink dark:text-pearl">
              {result ? result.stats.face_count.toLocaleString() : "—"}
            </strong>
          </div>
          <div className="p-2.5 rounded-xl bg-pearl-200/65 dark:bg-ink-800/65">
            <span className="text-[10px] text-ink/55 dark:text-pearl/55 block">
              Format / Size
            </span>
            <strong className="text-ink dark:text-pearl uppercase">
              {result ? `${activeFormat} • ${formatBytes(activeFileSize)}` : activeFormat}
            </strong>
          </div>
          <div className="col-span-2 p-2.5 rounded-xl bg-pearl-200/65 dark:bg-ink-800/65">
            <span className="text-[10px] text-ink/55 dark:text-pearl/55 block">Creation Time</span>
            <strong className="text-ink dark:text-pearl text-[11px]">
              {result
                ? `${new Date(result.created_at).toLocaleString()} (${(
                    result.duration_ms / 1000
                  ).toFixed(2)}s)`
                : "Not generated yet"}
            </strong>
          </div>
        </div>
      </div>

      {/* Save Metadata Form */}
      <div className="pt-3 border-t border-ink/10 dark:border-pearl/10 space-y-2.5">
        <p className="text-xs font-bold text-ink dark:text-pearl">Workspace Metadata</p>

        {savedProjectId ? (
          <div className="rounded-xl bg-coral/10 border border-coral/25 p-2.5 text-xs font-semibold text-coral flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            Saved to My Projects
          </div>
        ) : (
          <>
            <select
              value={category}
              onChange={(e) => onCategoryChange(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl border border-ink/12 dark:border-pearl/15 bg-pearl-50 dark:bg-ink-900 text-xs text-ink dark:text-pearl"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => onDescriptionChange(e.target.value)}
              placeholder="Project notes (optional)..."
              className="w-full px-3 py-1.5 rounded-xl border border-ink/12 dark:border-pearl/15 bg-pearl-50 dark:bg-ink-900 text-xs text-ink dark:text-pearl"
            />
            <label className="flex items-center gap-2 text-[11px] text-ink/75 dark:text-pearl/75 cursor-pointer">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => onIsPublicChange(e.target.checked)}
                className="rounded text-coral"
              />
              Publish to Public 3D Gallery
            </label>
          </>
        )}
      </div>
    </GlassCard>
  );
};
