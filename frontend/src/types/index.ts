export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
  provider: "supabase" | "local_preview";
}

export interface EngineInfo {
  id: string;
  name: string;
  available: boolean;
  device: string;
  notes: string;
}

export interface BackendHealth {
  status: string;
  service: string;
  version: string;
  gpu_available: boolean;
  active_default_engine: string;
  engines: EngineInfo[];
}

export interface MeshDimensions {
  width: number;
  height: number;
  depth: number;
}

export interface MeshStats {
  vertex_count: number;
  face_count: number;
  is_watertight: boolean;
  is_volume?: boolean;
  normals_valid?: boolean;
  manufacturing_ready?: boolean;
  dimensions: MeshDimensions;
  file_sizes_bytes: Record<string, number>;
}

export interface ColorSwatch {
  hex: string;
  ratio: number;
  role: string;
}

export interface MaterialEstimate {
  finish: string;
  roughness: number;
  metalness: number;
  texture_detail_score: number;
}

export interface PreprocessResult {
  job_id: string;
  segmentation_method: string;
  original_url: string;
  preprocessed_url: string;
  mask_url: string;
  width: number;
  height: number;
  foreground_ratio: number;
  dominant_colors: string[];
  color_distribution?: ColorSwatch[];
  material_estimate?: MaterialEstimate | null;
}

export interface GenerationResult {
  job_id: string;
  title: string;
  status: string;
  engine_requested: string;
  engine_executed: string;
  segmentation_method: string;
  depth_method: string;
  duration_ms: number;
  original_url: string;
  preprocessed_url: string;
  depth_map_url: string;
  glb_url: string;
  obj_url?: string | null;
  stl_url?: string | null;
  dominant_colors: string[];
  color_distribution?: ColorSwatch[];
  material_estimate?: MaterialEstimate | null;
  texture_info: string;
  primary_format: string;
  stats: MeshStats;
  created_at: string;
  note?: string | null;
  limitation_notice?: string;
}

export interface ProjectItem {
  id: string;
  user_id?: string | null;
  title: string;
  description: string;
  category: string;
  status: string;
  engine_used: string;
  source_image_url: string;
  preprocessed_image_url: string;
  depth_map_url: string;
  glb_url: string;
  obj_url?: string | null;
  stl_url?: string | null;
  vertex_count: number;
  face_count: number;
  dimensions: MeshDimensions;
  is_public: boolean;
  created_at: string;
}

export interface HistoryItem {
  id: string;
  job_id: string;
  title: string;
  engine_requested: string;
  engine_executed: string;
  status: string;
  duration_ms: number;
  vertex_count: number;
  face_count: number;
  input_image_url?: string | null;
  glb_url?: string | null;
  error_message?: string | null;
  created_at: string;
  user_id?: string | null;
}

export interface WorkspaceStats {
  total_projects: number;
  models_generated: number;
  completed_generations: number;
  storage_used_bytes: number;
}

export interface SampleAsset {
  id: string;
  title: string;
  category:
    | "Furniture"
    | "Electronics"
    | "Household"
    | "Mechanical"
    | "Fashion"
    | "Vehicles"
    | "Sculptures"
    | "Others";
  assetType: "sample_procedural" | "generated_output";
  description: string;
  presetShape: "camera" | "sneaker" | "chair" | "drone" | "prototype" | "sculpture" | "lamp";
  primaryColor: string;
  accentColor: string;
}
