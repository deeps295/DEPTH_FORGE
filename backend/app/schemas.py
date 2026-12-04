from typing import Any, Dict, Generic, List, Optional, TypeVar
from pydantic import BaseModel, Field

T = TypeVar("T")


class ApiResponse(BaseModel, Generic[T]):
    success: bool = True
    message: str = "OK"
    data: Optional[T] = None


class EngineInfo(BaseModel):
    id: str
    name: str
    available: bool
    device: str
    notes: str


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    gpu_available: bool
    active_default_engine: str
    engines: List[EngineInfo]


class ColorSwatch(BaseModel):
    hex: str
    ratio: float
    role: str = "dominant"


class MaterialEstimate(BaseModel):
    finish: str
    roughness: float
    metalness: float
    texture_detail_score: float


class PreprocessResponse(BaseModel):
    job_id: str
    segmentation_method: str
    original_url: str
    preprocessed_url: str
    mask_url: str
    original_width: int
    original_height: int
    width: int
    height: int
    foreground_ratio: float
    dominant_colors: List[str] = Field(default_factory=list)
    color_distribution: List[ColorSwatch] = Field(default_factory=list)
    material_estimate: Optional[MaterialEstimate] = None


class MeshDimensions(BaseModel):
    width: float
    height: float
    depth: float


class MeshStats(BaseModel):
    vertex_count: int
    face_count: int
    is_watertight: bool
    is_volume: bool = False
    normals_valid: bool = True
    manufacturing_ready: bool = False
    dimensions: MeshDimensions
    file_sizes_bytes: Dict[str, int]


class GenerationResponse(BaseModel):
    job_id: str
    title: str
    status: str
    progress_stage: str = "completed"
    engine_requested: str
    engine_executed: str
    segmentation_method: str
    depth_method: str
    duration_ms: int
    original_url: str
    preprocessed_url: str
    depth_map_url: str
    glb_url: str
    obj_url: Optional[str] = None
    stl_url: Optional[str] = None
    dominant_colors: List[str] = Field(default_factory=list)
    color_distribution: List[ColorSwatch] = Field(default_factory=list)
    material_estimate: Optional[MaterialEstimate] = None
    texture_info: str = "UV texture atlas + PBR material"
    primary_format: str = "glb"
    stats: Optional[MeshStats] = None
    created_at: str
    completed_at: Optional[str] = None
    note: Optional[str] = None
    error_message: Optional[str] = None
    limitation_notice: str = (
        "Single-image reconstruction: hidden rear surfaces, unseen geometry, and exact physical materials "
        "are inferred from visible front cues and cannot be recovered with certainty from one photo."
    )


class ProjectRecord(BaseModel):
    id: str
    user_id: Optional[str] = None
    title: str
    description: str = ""
    category: str = "Product Prototype"
    status: str = "completed"
    engine_used: str
    source_image_url: str
    preprocessed_image_url: str
    depth_map_url: str
    glb_url: str
    obj_url: Optional[str] = None
    stl_url: Optional[str] = None
    vertex_count: int
    face_count: int
    dimensions: MeshDimensions
    is_public: bool = False
    created_at: str


class ProjectCreateRequest(BaseModel):
    job_id: str
    title: str = Field(..., min_length=1, max_length=120)
    description: str = Field(default="", max_length=1000)
    category: str = Field(default="Product Prototype", max_length=60)
    is_public: bool = False
    user_id: Optional[str] = None


class ProjectUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=120)
    description: Optional[str] = Field(default=None, max_length=1000)
    category: Optional[str] = Field(default=None, max_length=60)
    is_public: Optional[bool] = None


class HistoryEntry(BaseModel):
    id: str
    job_id: str
    title: str
    engine_requested: str
    engine_executed: str
    status: str
    duration_ms: int
    vertex_count: int
    face_count: int
    input_image_url: Optional[str] = None
    glb_url: Optional[str] = None
    error_message: Optional[str] = None
    created_at: str
    user_id: Optional[str] = None
    extra: Dict[str, Any] = Field(default_factory=dict)


class WorkspaceStats(BaseModel):
    total_projects: int
    models_generated: int
    completed_generations: int
    storage_used_bytes: int


class UploadResponse(BaseModel):
    image_id: str
    upload_id: str
    filename: str
    content_type: str
    size_bytes: int
    width: int
    height: int
    original_url: str


class FeedbackRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    email: str = Field(..., min_length=3, max_length=160)
    category: str = Field(default="General", max_length=60)
    message: str = Field(..., min_length=5, max_length=2000)


class FeedbackResponse(BaseModel):
    id: str
    status: str
    created_at: str

