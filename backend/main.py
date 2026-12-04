"""DepthForge FastAPI Application Entrypoint."""

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from app.api.routes import router as api_router
from app.config import settings

app = FastAPI(
    title="DepthForge API",
    description="AI-Powered Image-to-3D Model Generation Platform Backend",
    version="1.0.0",
)


@app.exception_handler(HTTPException)
async def http_exception_handler(_request: Request, exc: HTTPException) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "message": str(exc.detail),
            "detail": exc.detail,
            "data": None,
        },
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(_request: Request, exc: RequestValidationError) -> JSONResponse:
    return JSONResponse(
        status_code=422,
        content={
            "success": False,
            "message": "Request validation failed",
            "detail": exc.errors(),
            "data": None,
        },
    )

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Ensure storage directories exist before mounting StaticFiles
storage_root = settings.storage_path
app.mount("/storage", StaticFiles(directory=str(storage_root)), name="storage")
app.include_router(api_router)


@app.get("/")
def root() -> dict:
    return {
        "service": "DepthForge",
        "tagline": "Transform Images Into Dimensions",
        "docs": "/docs",
        "health": "/api/health",
    }
