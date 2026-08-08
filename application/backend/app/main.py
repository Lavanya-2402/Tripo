import time
import logging
from contextlib import asynccontextmanager
from uuid import UUID

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError

from app.core.config import settings
from app.core.database import init_db, close_db, AsyncSessionLocal
from app.core.exceptions import TripoException
from app.core.security import verify_token
from app.views.api import api_router
from app.tasks.cleanup import cleanup_expired_sessions
from app.tasks.travel_scheduler import start_scheduler, stop_scheduler
from app.services.cache.redis_service import redis_service
from app.models.system.system_log import SystemLog
from app.mcp.server import mcp as mcp_server
from app.services.llm.providers import GeminiProvider
from app.services.llm.router import ResilientLLMRouter
from app.services.chat.reference.ingestion import ingest_if_empty
from app.services.chat.reference.rag_cache import rag_cache
from app.services.chat.reference.services_bundle import RagServices
from app.services.retrieval.embeddings import get_embedder
from app.services.retrieval.engine import RetrievalPipeline
from app.services.retrieval.stores import QdrantVectorStore
import app.models  # Register all models # noqa: F401

# Configure logging
logging.basicConfig(
    level=settings.LOG_LEVEL,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan events (Startup and Shutdown).
    """
    logger.info(f"🚀 {settings.PROJECT_NAME} starting up...")
    await init_db()
    logger.info("✅ Database connected")

    await redis_service.initialize()

    start_scheduler()

    rag_embedder = get_embedder(settings, cache=rag_cache)
    rag_vector_store = QdrantVectorStore(
        collection=settings.QDRANT_COLLECTION, dimension=settings.EMBEDDING_DIM,
        path=settings.QDRANT_PATH, url=settings.QDRANT_URL,
    )
    rag_llm_provider = GeminiProvider(settings.GEMINI_API_KEY, settings.GEMINI_MODEL) if settings.GEMINI_API_KEY else None
    rag_llm_router = ResilientLLMRouter(
        rag_llm_provider, max_retries=settings.LLM_MAX_RETRIES, circuit_seconds=settings.LLM_CIRCUIT_SECONDS,
        cache=rag_cache, route_name="chat",
    )
    rag_retrieval = RetrievalPipeline(rag_embedder, rag_vector_store, rag_llm_router, rerank_model=settings.RERANK_MODEL)
    try:
        await ingest_if_empty(rag_vector_store, rag_embedder)
    except Exception as e:
        logger.warning(f"RAG ingestion skipped due to error: {e}")
    app.state.rag_services = RagServices(
        cache=rag_cache, embedder=rag_embedder, vector_store=rag_vector_store,
        retrieval=rag_retrieval, llm_router=rag_llm_router,
    )

    logger.info("=" * 60)
    logger.info(f"  App: {settings.PROJECT_NAME} v{settings.VERSION}")
    logger.info(f"  Env: {settings.ENVIRONMENT}")
    logger.info(f"  Debug: {settings.DEBUG}")
    logger.info(f"  Docs: {settings.FRONTEND_URL}/docs")
    logger.info("=" * 60)

    if settings.MCP_ENABLED:
        # The MCP streamable-HTTP transport needs its session manager running for the
        # lifetime of the app; nest our yield inside it so both start/stop together.
        async with mcp_server.session_manager.run():
            yield
    else:
        yield

    logger.info(f"🛑 {settings.PROJECT_NAME} shutting down...")
    stop_scheduler()
    await redis_service.close()
    await close_db()
    logger.info("✅ Database closed")


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="AI-assisted travel planning platform - Search, plan, book!",
    openapi_url="/openapi.json",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)


# --------------------------------------------------------------------------
# Middleware
# --------------------------------------------------------------------------

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[str(origin) for origin in settings.BACKEND_CORS_ORIGINS],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Trusted Host (Security for Production)
if not settings.DEBUG and "*" not in settings.ALLOWED_HOSTS:
    app.add_middleware(
        TrustedHostMiddleware,
        allowed_hosts=settings.ALLOWED_HOSTS
    )

# --------------------------------------------------------------------------
# System Logging Middleware
# --------------------------------------------------------------------------

async def log_request_to_db(request: Request, status_code: int, duration_ms: float, error: str = None):
    try:
        async with AsyncSessionLocal() as db:
            user_id = None
            
            auth_header = request.headers.get("Authorization")
            if auth_header and "Bearer " in auth_header:
                token = auth_header.split(" ")[1]
                payload = verify_token(token, token_type="access")
                if payload:
                    try:
                        user_id = UUID(payload.get("sub"))
                    except Exception:
                        pass
            
            if not user_id:
                token = request.cookies.get("access_token")
                if token:
                    clean_token = token.replace("Bearer ", "") if token.startswith("Bearer ") else token
                    payload = verify_token(clean_token, token_type="access")
                    if payload and payload.get("sub"):
                        try:
                            user_id = UUID(payload.get("sub"))
                        except Exception:
                            pass

            log_entry = SystemLog(
                action=f"{request.method} {request.url.path}",
                status="FAILURE" if status_code >= 400 else "SUCCESS",
                user_id=user_id,
                ip_address=request.client.host if request.client else None,
                duration_ms=int(duration_ms),
                details={
                    "status_code": status_code,
                    "query_params": dict(request.query_params),
                    "user_agent": request.headers.get("user-agent"),
                    "error": error
                }
            )
            db.add(log_entry)
            await db.commit()
    except Exception as e:
        logger.error(f"LOGGING ERROR: {e}")


@app.middleware("http")
async def system_logging_middleware(request: Request, call_next):
    start_time = time.time()
    
    try:
        response = await call_next(request)
        status_code = response.status_code
    except Exception as e:
        status_code = 500
        await log_request_to_db(request, status_code, (time.time() - start_time) * 1000, error=str(e))
        raise e
    
    method = request.method
    should_log = (
        method in ["POST", "PUT", "PATCH", "DELETE"] or
        status_code >= 400
    )

    if should_log:
        duration_ms = (time.time() - start_time) * 1000
        await log_request_to_db(request, status_code, duration_ms)

    return response


# --------------------------------------------------------------------------
# Exception Handlers
# --------------------------------------------------------------------------

@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """Handle Pydantic validation errors (422)"""
    errors = exc.errors()
    logger.error(f"Validation error on {request.method} {request.url.path}: {errors}")
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "detail": errors,
            "body": exc.body if hasattr(exc, 'body') else None
        }
    )

@app.exception_handler(TripoException)
async def tripo_exception_handler(request: Request, exc: TripoException):
    """Handle application-specific logic exceptions"""
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail}
    )

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Handle unexpected server errors"""
    import traceback
    logger.error(f"Unhandled exception: {exc}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "Internal server error"}
    )

# --------------------------------------------------------------------------
# Routes
# --------------------------------------------------------------------------

@app.get("/", tags=["Root"])
async def root():
    return {
        "message": f"Welcome to {settings.PROJECT_NAME} API",
        "version": settings.VERSION,
        "docs_url": "/docs"
    }

@app.get("/health", tags=["Health"])
async def health_check():
    return {
        "status": "healthy",
        "app": settings.PROJECT_NAME,
        "environment": settings.ENVIRONMENT
    }

app.include_router(api_router, prefix="/api/v1")

if settings.MCP_ENABLED:
    # Exposes Tripo's read-only travel tools (flights/hotels/activities/weather/currency/
    # air-quality/holidays/country-info/events) to any MCP-compatible client over HTTP.
    app.mount("/mcp", mcp_server.streamable_http_app())


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=settings.DEBUG,
        log_level=settings.LOG_LEVEL.lower()
    )
