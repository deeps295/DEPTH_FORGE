import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  CheckCircle2,
  Download,
  FolderPlus,
  Loader2,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { AppLayout } from "../../components/layout/AppLayout";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { MagneticButton } from "../../components/background/MotionPrimitives";
import {
  QUALITY_PRESETS,
  StudioInputPanel,
  type QualityPresetId,
} from "../../components/studio/StudioInputPanel";
import { StudioViewerPanel } from "../../components/studio/StudioViewerPanel";
import { StudioInfoPanel } from "../../components/studio/StudioInfoPanel";
import { useAuth } from "../../context/AuthContext";
import {
  createProject,
  downloadModelFile,
  fetchEngines,
  fetchModelJobById,
  generateModel,
  preprocessUpload,
  resolveBackendUrl,
  type CropBox,
} from "../../lib/api";
import { loadUserPreferences } from "../../lib/preferences";
import type { EngineInfo, GenerationResult, PreprocessResult } from "../../types";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/jpg", "image/png"]);
const MAX_FILE_BYTES = 15 * 1024 * 1024;
const DEFAULT_CROP: CropBox = { x: 0, y: 0, w: 1, h: 1 };

function createSyntheticTestImageFile(): Promise<File> {
  return new Promise((resolve) => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#F8FAFC";
    ctx.fillRect(0, 0, 512, 512);

    ctx.fillStyle = "#0F172A";
    ctx.beginPath();
    ctx.roundRect(104, 152, 304, 212, 34);
    ctx.fill();

    ctx.fillStyle = "#334155";
    ctx.beginPath();
    ctx.roundRect(142, 126, 140, 32, 12);
    ctx.fill();

    ctx.fillStyle = "#FF6B6B";
    ctx.beginPath();
    ctx.arc(348, 134, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#1E293B";
    ctx.beginPath();
    ctx.arc(260, 260, 76, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#FF6B6B";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(260, 260, 58, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#F8FAFC";
    ctx.beginPath();
    ctx.arc(244, 244, 14, 0, Math.PI * 2);
    ctx.fill();

    canvas.toBlob((blob) => {
      resolve(new File([blob!], "studio-camera-sample.png", { type: "image/png" }));
    }, "image/png");
  });
}

export const StudioPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialPrefs = loadUserPreferences();

  const [engines, setEngines] = useState<EngineInfo[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [originalPreviewUrl, setOriginalPreviewUrl] = useState<string | null>(null);
  const [preprocessed, setPreprocessed] = useState<PreprocessResult | null>(null);
  const [preprocessing, setPreprocessing] = useState(false);

  // Generation Settings (seeded from saved user preferences)
  const [title, setTitle] = useState("Untitled 3D Model");
  const [engine, setEngine] = useState("auto");
  const [removeBg, setRemoveBg] = useState(initialPrefs.defaultRemoveBackground);
  const [cropBox, setCropBox] = useState<CropBox>(DEFAULT_CROP);
  const [qualityPreset, setQualityPreset] = useState<QualityPresetId>(initialPrefs.defaultQuality);
  const [preserveColors, setPreserveColors] = useState(initialPrefs.defaultPreserveColors);
  const [outputFormat, setOutputFormat] = useState<"glb" | "obj" | "stl">(
    initialPrefs.defaultOutputFormat
  );
  const [depthScale, setDepthScale] = useState(0.42);

  // Pipeline state
  const [generating, setGenerating] = useState(false);
  const [stageText, setStageText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GenerationResult | null>(null);

  // Save Project Metadata
  const [category, setCategory] = useState("Product Prototype");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(initialPrefs.defaultPublicVisibility);
  const [saving, setSaving] = useState(false);
  const [savedProjectId, setSavedProjectId] = useState<string | null>(null);
  const [downloadingFmt, setDownloadingFmt] = useState<string | null>(null);

  useEffect(() => {
    fetchEngines()
      .then(setEngines)
      .catch(() => setEngines([]));
  }, []);

  // Support View (?job_id=...) and Retry (?retry_job_id=...) links from Generation History
  useEffect(() => {
    const viewJobId = searchParams.get("job_id");
    const retryJobId = searchParams.get("retry_job_id");

    if (viewJobId) {
      fetchModelJobById(viewJobId)
        .then((job) => {
          setResult(job);
          setTitle(job.title);
          setOriginalPreviewUrl(resolveBackendUrl(job.original_url));
        })
        .catch(() => {});
    } else if (retryJobId) {
      const origUrl = resolveBackendUrl(`/storage/models/${retryJobId}/original.png`);
      fetch(origUrl)
        .then((res) => (res.ok ? res.blob() : Promise.reject(new Error("Missing original"))))
        .then((blob) => {
          const retryFile = new File([blob], `retry-${retryJobId}.png`, { type: "image/png" });
          handleSelectFile(retryFile);
        })
        .catch(() => {});
    }
  }, [searchParams]);

  useEffect(() => {
    return () => {
      if (originalPreviewUrl && originalPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(originalPreviewUrl);
      }
    };
  }, [originalPreviewUrl]);

  const runPreprocess = async (
    fileToProcess: File,
    nextRemoveBg: boolean,
    nextCrop: CropBox | null
  ) => {
    setPreprocessing(true);
    setError(null);
    try {
      const prep = await preprocessUpload(fileToProcess, nextRemoveBg, nextCrop);
      setPreprocessed(prep);
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ||
          "Unable to reach the image preparation service right now. Please try again."
      );
    } finally {
      setPreprocessing(false);
    }
  };

  const handleSelectFile = (file: File) => {
    const extValid = /\.(jpe?g|png)$/i.test(file.name);
    if (!ALLOWED_TYPES.has(file.type.toLowerCase()) && !extValid) {
      setError("Unsupported file type. Please upload a JPG or PNG image.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError("File exceeds the 15 MB maximum limit.");
      return;
    }

    if (originalPreviewUrl) URL.revokeObjectURL(originalPreviewUrl);
    setSelectedFile(file);
    setOriginalPreviewUrl(URL.createObjectURL(file));
    setPreprocessed(null);
    setResult(null);
    setSavedProjectId(null);
    setCropBox(DEFAULT_CROP);
    setError(null);

    const cleanStem = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]+/g, " ").trim();
    if (cleanStem) setTitle(cleanStem);

    void runPreprocess(file, removeBg, DEFAULT_CROP);
  };

  const handleRemoveImage = () => {
    if (originalPreviewUrl) URL.revokeObjectURL(originalPreviewUrl);
    setSelectedFile(null);
    setOriginalPreviewUrl(null);
    setPreprocessed(null);
    setResult(null);
    setSavedProjectId(null);
    setCropBox(DEFAULT_CROP);
    setError(null);
  };

  const handleResetPreprocessing = () => {
    if (!selectedFile) return;
    setRemoveBg(true);
    setCropBox(DEFAULT_CROP);
    void runPreprocess(selectedFile, true, DEFAULT_CROP);
  };

  const handleLoadTestPhoto = async () => {
    const sample = await createSyntheticTestImageFile();
    handleSelectFile(sample);
  };

  const handleGenerate = async () => {
    if (!selectedFile) return;
    setError(null);
    setGenerating(true);
    setSavedProjectId(null);
    setStageText("Segmenting foreground and preserving original upload...");

    const preset = QUALITY_PRESETS[qualityPreset];
    try {
      const timer = setTimeout(
        () => setStageText("Reconstructing watertight 3D mesh and vertex colours..."),
        750
      );
      const res = await generateModel({
        file: selectedFile,
        title,
        engine,
        removeBackground: removeBg,
        gridResolution: preset.gridResolution,
        smoothIterations: preset.smoothIterations,
        depthScale,
        preserveColors,
        outputFormat,
        crop: cropBox,
        userId: user?.id,
      });
      clearTimeout(timer);
      if (!res || !res.glb_url) {
        throw new Error(
          "No 3D model URL returned. Close any older server on port 8000 and run the AG_DEPTHFORGE backend."
        );
      }
      setResult(res);
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          "3D generation could not be completed. Please try again shortly."
      );
    } finally {
      setGenerating(false);
      setStageText("");
    }
  };

  const handleSaveProject = async () => {
    if (!result || savedProjectId) return;
    setSaving(true);
    setError(null);
    try {
      const saved = await createProject({
        job_id: result.job_id,
        title: title.trim() || result.title,
        description,
        category,
        is_public: isPublic,
        user_id: user?.id,
      });
      setSavedProjectId(saved.id);
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Failed to save project.");
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadModel = async (fmt: "glb" | "obj" | "stl") => {
    if (!result) return;
    setDownloadingFmt(fmt);
    setError(null);
    try {
      await downloadModelFile(
        `/api/models/${result.job_id}/export/${fmt}`,
        `depthforge-${result.job_id}.${fmt}`
      );
    } catch (err: any) {
      setError(
        err?.response?.data?.detail || err?.message || `Failed to download ${fmt.toUpperCase()} model.`
      );
    } finally {
      setDownloadingFmt(null);
    }
  };

  const statusLabel = generating
    ? "Generating"
    : preprocessing
    ? "Preprocessing"
    : result
    ? "Completed"
    : selectedFile
    ? "Ready"
    : "Idle";

  return (
    <AppLayout>
      <div className="space-y-4">
        {/* Studio Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <StatusBadge tone="coral">DepthForge AI Studio</StatusBadge>
            <h1 className="text-2xl font-extrabold text-ink dark:text-pearl mt-1">
              Image-to-3D Reconstruction Workspace
            </h1>
          </div>
          <button
            type="button"
            onClick={handleLoadTestPhoto}
            className="px-4 py-2 rounded-full text-xs font-semibold border border-ink/15 dark:border-pearl/15 text-ink dark:text-pearl hover:border-coral hover:text-coral transition-colors"
          >
            Load Sample Test Image
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-coral/40 bg-coral/10 px-4 py-3 text-xs font-medium text-coral"
          >
            {error}
          </div>
        )}

        {/* Three-Panel Desktop Workspace */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
          {/* Left Panel — Image Input & Generation Settings */}
          <div className="xl:col-span-3">
            <StudioInputPanel
              selectedFile={selectedFile}
              originalPreviewUrl={originalPreviewUrl}
              preprocessed={preprocessed}
              preprocessing={preprocessing}
              onSelectFile={handleSelectFile}
              onRemoveImage={handleRemoveImage}
              onRunPreprocess={(nextBg, nextCrop) =>
                selectedFile &&
                runPreprocess(
                  selectedFile,
                  nextBg ?? removeBg,
                  nextCrop !== undefined ? nextCrop : cropBox
                )
              }
              onResetPreprocessing={handleResetPreprocessing}
              title={title}
              onTitleChange={setTitle}
              removeBg={removeBg}
              onRemoveBgChange={setRemoveBg}
              cropBox={cropBox}
              onCropBoxChange={setCropBox}
              qualityPreset={qualityPreset}
              onQualityPresetChange={setQualityPreset}
              preserveColors={preserveColors}
              onPreserveColorsChange={setPreserveColors}
              outputFormat={outputFormat}
              onOutputFormatChange={setOutputFormat}
              depthScale={depthScale}
              onDepthScaleChange={setDepthScale}
              engine={engine}
              onEngineChange={setEngine}
              engines={engines}
            />
          </div>

          {/* Centre Panel — Large 3D Viewer */}
          <div className="xl:col-span-6">
            <StudioViewerPanel
              hasImage={Boolean(selectedFile)}
              originalPreviewUrl={originalPreviewUrl}
              generating={generating}
              stageText={stageText}
              result={result}
            />
          </div>

          {/* Right Panel — Model Information */}
          <div className="xl:col-span-3">
            <StudioInfoPanel
              title={title}
              statusLabel={statusLabel}
              originalPreviewUrl={originalPreviewUrl}
              preprocessed={preprocessed}
              result={result}
              outputFormat={outputFormat}
              category={category}
              onCategoryChange={setCategory}
              description={description}
              onDescriptionChange={setDescription}
              isPublic={isPublic}
              onIsPublicChange={setIsPublic}
              savedProjectId={savedProjectId}
            />
          </div>
        </div>

        {/* 10.5 Bottom Action Bar */}
        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-coral/40 bg-coral/10 px-4 py-2.5 text-xs font-medium text-coral"
          >
            {error}
          </div>
        )}
        <div className="glass-panel rounded-[22px] p-4 flex flex-wrap items-center justify-between gap-3 sticky bottom-4 z-20 shadow-glass">
          <div className="flex flex-wrap items-center gap-2.5">
            <MagneticButton
              type="button"
              variant="coral"
              disabled={!selectedFile || generating}
              onClick={handleGenerate}
            >
              {generating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Generating 3D Model...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Generate 3D Model
                </>
              )}
            </MagneticButton>

            <MagneticButton
              type="button"
              variant="ghost"
              disabled={!result || !selectedFile || generating}
              onClick={handleGenerate}
            >
              <RefreshCw className="w-4 h-4" />
              Generate Again
            </MagneticButton>

            <MagneticButton
              type="button"
              variant="navy"
              disabled={!result || saving || Boolean(savedProjectId)}
              onClick={handleSaveProject}
            >
              {savedProjectId ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-coral" />
                  Saved
                </>
              ) : saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <FolderPlus className="w-4 h-4" />
                  Save Project
                </>
              )}
            </MagneticButton>

            {savedProjectId && (
              <button
                type="button"
                onClick={() => navigate(`/app/projects/${savedProjectId}`)}
                className="text-xs font-semibold text-coral hover:underline px-2"
              >
                Open Project →
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {result ? (
              <>
                <button
                  type="button"
                  disabled={downloadingFmt === "glb"}
                  onClick={() => void handleDownloadModel("glb")}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-coral text-pearl text-xs font-semibold shadow-coral hover:bg-coral-600 transition-colors disabled:opacity-60"
                >
                  {downloadingFmt === "glb" ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  Download GLB
                </button>
                {outputFormat !== "glb" && (
                  <button
                    type="button"
                    disabled={downloadingFmt === outputFormat}
                    onClick={() => void handleDownloadModel(outputFormat)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-ink text-pearl dark:bg-pearl dark:text-ink text-xs font-semibold hover:bg-coral hover:text-pearl transition-colors uppercase disabled:opacity-60"
                  >
                    {downloadingFmt === outputFormat ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                    {outputFormat}
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                disabled
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-ink/15 dark:bg-pearl/15 text-ink/45 dark:text-pearl/45 text-xs font-semibold cursor-not-allowed"
              >
                <Download className="w-4 h-4" />
                Download GLB
              </button>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
};
