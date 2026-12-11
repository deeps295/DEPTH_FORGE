import axios from "axios";
import { isSupabaseConfigured, supabase } from "./supabase";
import type {
  BackendHealth,
  EngineInfo,
  GenerationResult,
  HistoryItem,
  PreprocessResult,
  ProjectItem,
  WorkspaceStats,
} from "../types";

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 120000,
});

apiClient.interceptors.request.use(async (config) => {
  if (isSupabaseConfigured && supabase) {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } else {
    const localId = localStorage.getItem("depthforge_local_session_v1");
    if (localId) {
      config.headers["X-DepthForge-User-Id"] = localId;
    }
  }
  return config;
});

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

function unwrap<T>(payload: ApiEnvelope<T> | T): T {
  if (
    payload &&
    typeof payload === "object" &&
    "success" in payload &&
    "data" in payload
  ) {
    return (payload as ApiEnvelope<T>).data;
  }
  return payload as T;
}

export function resolveBackendUrl(path?: string | null): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${API_BASE_URL}${path}`;
}

export async function downloadModelFile(urlPath: string, filename: string): Promise<void> {
  const resolved = resolveBackendUrl(urlPath);
  const response = await apiClient.get<Blob>(resolved, { responseType: "blob" });
  const blob = response.data instanceof Blob ? response.data : new Blob([response.data]);
  const blobUrl = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement("a");
    anchor.href = blobUrl;
    anchor.download = filename;
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
  }
}

export async function fetchHealth(): Promise<BackendHealth> {
  const { data } = await apiClient.get<ApiEnvelope<BackendHealth>>("/api/health");
  return unwrap(data);
}

export async function fetchEngines(): Promise<EngineInfo[]> {
  const { data } = await apiClient.get<ApiEnvelope<EngineInfo[]>>("/api/engines");
  return unwrap(data);
}

export async function uploadImageFile(file: File): Promise<{
  image_id: string;
  upload_id: string;
  original_url: string;
  width: number;
  height: number;
}> {
  const form = new FormData();
  form.append("file", file);
  const { data } = await apiClient.post<
    ApiEnvelope<{
      image_id: string;
      upload_id: string;
      original_url: string;
      width: number;
      height: number;
    }>
  >("/api/upload", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return unwrap(data);
}

export interface CropBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export async function preprocessUpload(
  file: File,
  removeBackground: boolean,
  crop?: CropBox | null
): Promise<PreprocessResult> {
  const form = new FormData();
  form.append("file", file);
  form.append("remove_background", String(removeBackground));
  if (crop) {
    form.append("crop_x", String(crop.x));
    form.append("crop_y", String(crop.y));
    form.append("crop_w", String(crop.w));
    form.append("crop_h", String(crop.h));
  }
  const { data } = await apiClient.post<ApiEnvelope<PreprocessResult>>("/api/preprocess", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return unwrap(data);
}

export async function generateModel(params: {
  file: File;
  title: string;
  engine: string;
  removeBackground: boolean;
  gridResolution: number;
  depthScale: number;
  smoothIterations?: number;
  preserveColors?: boolean;
  outputFormat?: string;
  crop?: CropBox | null;
  userId?: string;
}): Promise<GenerationResult> {
  const form = new FormData();
  form.append("file", params.file);
  form.append("title", params.title);
  form.append("engine", params.engine);
  form.append("remove_background", String(params.removeBackground));
  form.append("grid_resolution", String(params.gridResolution));
  form.append("depth_scale", String(params.depthScale));
  if (params.smoothIterations !== undefined) {
    form.append("smooth_iterations", String(params.smoothIterations));
  }
  if (params.preserveColors !== undefined) {
    form.append("preserve_colors", String(params.preserveColors));
  }
  if (params.outputFormat) {
    form.append("output_format", params.outputFormat);
  }
  if (params.crop) {
    form.append("crop_x", String(params.crop.x));
    form.append("crop_y", String(params.crop.y));
    form.append("crop_w", String(params.crop.w));
    form.append("crop_h", String(params.crop.h));
  }
  if (params.userId) form.append("user_id", params.userId);

  const { data } = await apiClient.post<ApiEnvelope<GenerationResult>>("/api/generate", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return unwrap(data);
}

export async function fetchProjects(userId?: string, publicOnly = false): Promise<ProjectItem[]> {
  const { data } = await apiClient.get<ApiEnvelope<ProjectItem[]>>("/api/projects", {
    params: { user_id: userId, public_only: publicOnly },
  });
  return unwrap(data);
}

export async function createProject(payload: {
  job_id: string;
  title: string;
  description: string;
  category: string;
  is_public: boolean;
  user_id?: string;
}): Promise<ProjectItem> {
  const { data } = await apiClient.post<ApiEnvelope<ProjectItem>>("/api/projects", payload);
  return unwrap(data);
}

export async function fetchProjectById(id: string): Promise<ProjectItem> {
  const { data } = await apiClient.get<ApiEnvelope<ProjectItem>>(`/api/projects/${id}`);
  return unwrap(data);
}

export async function updateProject(
  id: string,
  payload: Partial<Pick<ProjectItem, "title" | "description" | "category" | "is_public">>
): Promise<ProjectItem> {
  const { data } = await apiClient.patch<ApiEnvelope<ProjectItem>>(`/api/projects/${id}`, payload);
  return unwrap(data);
}

export async function deleteProject(id: string, userId?: string): Promise<void> {
  await apiClient.delete(`/api/projects/${id}`, {
    params: { user_id: userId },
  });
}

export async function duplicateProject(id: string, userId?: string): Promise<ProjectItem> {
  const { data } = await apiClient.post<ApiEnvelope<ProjectItem>>(
    `/api/projects/${id}/duplicate`,
    null,
    { params: { user_id: userId } }
  );
  return unwrap(data);
}

export async function fetchModelJobById(jobId: string): Promise<GenerationResult> {
  const { data } = await apiClient.get<ApiEnvelope<GenerationResult>>(`/api/generate/${jobId}`);
  return unwrap(data);
}

export async function fetchHistory(userId?: string): Promise<HistoryItem[]> {
  const { data } = await apiClient.get<ApiEnvelope<HistoryItem[]>>("/api/history", {
    params: { user_id: userId },
  });
  return unwrap(data);
}

export async function fetchWorkspaceStats(userId?: string): Promise<WorkspaceStats> {
  const { data } = await apiClient.get<ApiEnvelope<WorkspaceStats>>("/api/stats", {
    params: { user_id: userId },
  });
  return unwrap(data);
}

export async function submitFeedback(payload: {
  name: string;
  email: string;
  category: string;
  message: string;
}): Promise<{ id: string; status: string; created_at: string }> {
  const { data } = await apiClient.post<
    ApiEnvelope<{ id: string; status: string; created_at: string }>
  >("/api/feedback", payload);
  return unwrap(data);
}

export async function loginRateLimitGate(
  email: string,
  action: "check" | "failure" | "reset"
): Promise<void> {
  await apiClient.post("/api/auth/login-rate-limit", { email, action });
}
