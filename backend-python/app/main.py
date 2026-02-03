"""
FastAPI Main Application
Intelligent ATS Resume Analysis API
"""

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import logging
import time
from contextlib import asynccontextmanager
from slowapi.errors import RateLimitExceeded

from .config import settings
from .api.routes import router
from .middleware.rate_limit import create_limiter, custom_rate_limit_handler

# Configure logging
logging.basicConfig(
    level=getattr(logging, settings.log_level),
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Lifespan context manager for startup/shutdown events
    """
    # Startup
    logger.info("Starting ATS Analysis API")
    logger.info(f"API Version: {settings.api_version}")
    logger.info(f"AI Provider: {settings.ai_provider}")

    # Pre-load models (they're loaded in service __init__)
    from .services.nlp_service import nlp_service
    from .services.similarity_service import similarity_service
    from .services.pii_service import pii_service

    # Initialize cache if enabled
    if settings.cache_enabled:
        from .services.cache_service import get_cache
        cache = get_cache(
            max_size=settings.cache_max_size,
            ttl_hours=settings.cache_ttl_hours,
            enable_stats=settings.cache_enable_stats
        )
        logger.info(
            f"Cache initialized: max_size={settings.cache_max_size}, "
            f"ttl={settings.cache_ttl_hours}h"
        )

    # Initialize rate limiter
    if settings.rate_limit_enabled:
        logger.info("Rate limiting enabled")
        logger.info(f"Free tier: {settings.free_analyses_per_day} analyses/day")
        logger.info(f"Auth tier: {settings.auth_analyses_per_day} analyses/day")
        logger.info(f"Premium tier: {settings.premium_analyses_per_day} analyses/day")

    logger.info("All services initialized successfully")

    yield

    # Shutdown
    logger.info("Shutting down ATS Analysis API")


# Create FastAPI app
app = FastAPI(
    title="ATS Resume Analysis API",
    description="Intelligent resume analysis using NLP and AI",
    version=settings.api_version,
    lifespan=lifespan
)

# Initialize rate limiter
limiter = create_limiter()
app.state.limiter = limiter

# Add rate limit exception handler
app.add_exception_handler(RateLimitExceeded, custom_rate_limit_handler)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Add request timing middleware
@app.middleware("http")
async def add_process_time_header(request: Request, call_next):
    """
    Add processing time to response headers
    """
    start_time = time.time()
    response = await call_next(request)
    process_time = time.time() - start_time
    response.headers["X-Process-Time"] = str(round(process_time, 3))
    return response


# Global exception handler
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """
    Global exception handler for unhandled errors
    """
    logger.error(f"Unhandled exception: {str(exc)}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={
            "detail": "Internal server error",
            "error": str(exc)
        }
    )


# Include API routes
app.include_router(router, prefix="/api/v1", tags=["analysis"])


# Root endpoint
@app.get("/")
async def root():
    """
    Root endpoint - API information
    """
    return {
        "name": "ATS Resume Analysis API",
        "version": settings.api_version,
        "status": "operational",
        "docs": "/docs",
        "health": "/api/v1/health"
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level=settings.log_level.lower()
    )
