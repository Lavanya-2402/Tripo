import os
from functools import lru_cache
from typing import Annotated, List, Optional, Union
from pydantic import Field, validator
from pydantic_settings import BaseSettings, SettingsConfigDict, NoDecode


class Settings(BaseSettings):
    PREMIUM_FEATURES_ENABLED: bool = Field(False, description="Enable premium features globally")
    
    model_config = SettingsConfigDict(
        env_file='.env',
        env_file_encoding='utf-8',
        case_sensitive=True,
        extra='ignore'
    )

    # --------------------------------------------------------------------------
    # Project Info
    # --------------------------------------------------------------------------
    PROJECT_NAME: str = Field("Tripo", description="Application name")
    VERSION: str = Field("1.0.0", description="Application version")
    API_V1_STR: str = Field("/api/v1", description="API Version 1 prefix")
    ENVIRONMENT: str = Field("development", description="Env: development, staging, production")
    DEBUG: bool = Field(False, description="Enable debug mode")
    LOG_LEVEL: str = Field("INFO", description="Logging level")

    # --------------------------------------------------------------------------
    # CORS & Connectivity
    # --------------------------------------------------------------------------
    FRONTEND_URL: str = Field("http://localhost:3000", description="Primary Frontend URL")
    
    BACKEND_CORS_ORIGINS: Annotated[List[str], NoDecode] = Field(
        [
            "http://localhost:3000",
            "http://localhost:8000",
            "http://127.0.0.1:3000", 
            "http://127.0.0.1:8000",
            "http://localhost:5173",
            "http://127.0.0.1:5173"
        ],
        description="List of allowed CORS origins"
    )
    
    ALLOWED_HOSTS: List[str] = Field(["*"], description="Allowed hosts")

    # --------------------------------------------------------------------------
    # Database
    # --------------------------------------------------------------------------
    DATABASE_URL: str = Field("postgresql://postgres:postgres@localhost:5432/tripo", env="DATABASE_URL")

    # --------------------------------------------------------------------------
    # Security - JWT
    # --------------------------------------------------------------------------
    SECRET_KEY: str = Field("change-this-secret-key-in-production-environment-32chars", min_length=32, description="JWT Secret Key")
    ALGORITHM: str = Field("HS256", description="Encryption algorithm")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(1440, description="Access token expiry in minutes (1 day)")
    REFRESH_TOKEN_EXPIRE_DAYS: int = Field(20, description="Refresh token expiry in days")

    # --------------------------------------------------------------------------
    # Security - Account Protection
    # --------------------------------------------------------------------------
    PASSWORD_MIN_LENGTH: int = Field(8, description="Minimum password length")
    MAX_LOGIN_ATTEMPTS: int = Field(5, description="Max failed login attempts before lock")
    ACCOUNT_LOCK_TIME_MINUTES: int = Field(15, description="Account lock duration in minutes")
    MAX_SESSIONS_PER_USER: int = Field(5, description="Max concurrent sessions allowed per user")

    # --------------------------------------------------------------------------
    # Email / SMTP
    # --------------------------------------------------------------------------
    SMTP_HOST: Optional[str] = Field(None, description="SMTP server hostname (e.g. smtp.gmail.com)")
    SMTP_PORT: int = Field(587, description="SMTP Port")
    SMTP_USER: Optional[str] = Field(None, description="SMTP Username")
    SMTP_PASSWORD: Optional[str] = Field(None, description="SMTP Password")
    EMAIL_FROM: str = Field("noreply@tripo.com", description="Default sender email")
    EMAIL_FROM_NAME: str = Field("Tripo", description="Default sender display name")

    # --------------------------------------------------------------------------
    # Rate Limits
    # --------------------------------------------------------------------------
    RATE_LIMIT_MINUTE: int = Field(120, description="General requests per minute")
    RATE_LIMIT_HOUR: int = Field(1000, description="General requests per hour")
    RATE_LIMIT_DAY: int = Field(5000, description="General requests per day")
    
    LOGIN_ATTEMPTS_PER_MINUTE: int = Field(5, description="Login attempts allowed per minute")
    LOGIN_ATTEMPTS_PER_HOUR: int = Field(20, description="Login attempts allowed per hour")

    # --------------------------------------------------------------------------
    # Travel Feature Settings
    # --------------------------------------------------------------------------
    OPENTRIPMAP_API_KEY: Optional[str] = Field(None, description="OpenTripMap API key for attractions search (free tier, optional)")
    TRAVEL_DISRUPTION_CHECK_INTERVAL_MINUTES: int = Field(15, description="Interval in minutes between automatic disruption checks for active itineraries")
    TRAVEL_SEARCH_CACHE_TTL_SECONDS: int = Field(1800, description="TTL for cached travel search results (weather/currency/attractions)")

    AMADEUS_API_KEY: Optional[str] = Field(None, description="Amadeus Self-Service API key for real flight search (free test tier, optional)")
    AMADEUS_API_SECRET: Optional[str] = Field(None, description="Amadeus Self-Service API secret")
    AMADEUS_BASE_URL: str = Field("https://test.api.amadeus.com", description="Amadeus API base URL (test or production)")

    LITEAPI_API_KEY: Optional[str] = Field(None, description="LiteAPI key for real hotel search (free sandbox tier, optional)")
    GOOGLE_PLACES_API_KEY: Optional[str] = Field(None, description="Google Places API key for optional hotel photo/review enrichment")

    TICKETMASTER_API_KEY: Optional[str] = Field(None, description="Ticketmaster Discovery API key for local events search (free tier, optional)")

    # --------------------------------------------------------------------------
    # LLM / Agent Settings
    # --------------------------------------------------------------------------
    GEMINI_API_KEY: Optional[str] = Field(None, description="Google Gemini API key for AI-generated itineraries (optional; rule-based path used if unset)")
    GEMINI_MODEL: str = Field("gemini-flash-latest", description="Gemini model used for the itinerary agent. Uses the 'latest' alias so it doesn't silently break when Google deprecates a dated model snapshot for new projects.")

    # --------------------------------------------------------------------------
    # MCP Settings
    # --------------------------------------------------------------------------
    MCP_ENABLED: bool = Field(True, description="Mount the Tripo travel tools MCP server at /mcp")

    # --------------------------------------------------------------------------
    # LLM Resilience (RAG chat)
    # --------------------------------------------------------------------------
    LLM_MAX_RETRIES: int = Field(2, description="Retry attempts before opening the LLM circuit breaker")
    LLM_CIRCUIT_SECONDS: int = Field(30, description="LLM circuit-breaker open duration after repeated failures")

    # --------------------------------------------------------------------------
    # Retrieval / Vector Store (RAG chat)
    # --------------------------------------------------------------------------
    QDRANT_PATH: str = Field(".data/qdrant", description="Embedded local Qdrant storage path")
    QDRANT_URL: Optional[str] = Field(None, description="If set, use a Qdrant server instead of embedded local mode")
    QDRANT_COLLECTION: str = Field("tripo_travel_knowledge", description="Qdrant collection name for guide/review chunks")
    EMBEDDING_PROVIDER: str = Field("sentence-transformers", description="sentence-transformers | hash (hash is a deterministic zero-dependency fallback for fast local verification)")
    EMBEDDING_MODEL: str = Field("sentence-transformers/all-MiniLM-L6-v2", description="Embedding model (lightweight, ~80MB)")
    EMBEDDING_DIM: int = Field(384, description="Embedding vector dimension for the configured model")
    RETRIEVAL_TOP_K: int = Field(6, description="Number of chunks returned by RetrievalPipeline.retrieve()")
    RERANK_MODEL: Optional[str] = Field(None, description="Optional cross-encoder rerank model id; if unset, fused-score sort is used")

    # --------------------------------------------------------------------------
    # CAG (cache-augmented generation)
    # --------------------------------------------------------------------------
    CAG_MATCH_THRESHOLD: float = Field(0.72, description="Cosine similarity threshold for a CAG pack hit")
    CAG_MAX_CONTEXT_CHARS: int = Field(3500, description="Max chars of CAG pack content sent to the LLM")
    SEMANTIC_CACHE_THRESHOLD: float = Field(0.94, description="Cosine similarity threshold for the semantic response cache")
    CAG_MAX_SEMANTIC_ENTRIES: int = Field(50, description="Max cached semantic entries kept per scope")
    RAG_CACHE_TTL_SECONDS: int = Field(3600, description="Default TTL for cached RAG responses/embeddings/history")

    # --------------------------------------------------------------------------
    # Conversation Memory (RAG chat)
    # --------------------------------------------------------------------------
    CONVERSATION_WINDOW_SIZE: int = Field(20, description="Max turns kept in the active conversation window")

    # --------------------------------------------------------------------------
    # File Storage (Cloudflare R2)
    # --------------------------------------------------------------------------
    R2_ENDPOINT_URL: str = Field("https://example.r2.cloudflarestorage.com", description="Cloudflare R2 endpoint URL")
    R2_ACCESS_KEY_ID: str = Field("r2-access-key-id", description="R2 access key ID")
    R2_SECRET_ACCESS_KEY: str = Field("r2-secret-access-key", description="R2 secret access key")
    R2_BUCKET_NAME: str = Field("tripo-bucket", description="R2 bucket name")
    R2_PUBLIC_URL: Optional[str] = Field(None, description="R2 public URL (optional)")
    
    # --------------------------------------------------------------------------
    # Redis
    # --------------------------------------------------------------------------
    REDIS_URL: str = Field("redis://redis:6379/0", description="Redis connection URL")

    # --------------------------------------------------------------------------
    # Computed Properties
    # --------------------------------------------------------------------------
    @property
    def asyncpg_url(self) -> str:
        """Helper to get the Async URL (primary)"""
        url = self.DATABASE_URL
        if url.startswith("postgresql://"):
            url = url.replace("postgresql://", "postgresql+asyncpg://", 1)
        
        if "sslmode=" in url:
            url = url.replace("sslmode=require", "ssl=require")
            url = url.replace("sslmode=prefer", "ssl=prefer")
            url = url.replace("sslmode=disable", "ssl=disable")
            url = url.replace("sslmode=allow", "ssl=allow")
            
        if "channel_binding=" in url:
            import re
            url = re.sub(r'([?&])channel_binding=[^&]*(&|$)', r'\1', url)
            url = url.rstrip('?&')
            
        return url

    @property
    def sync_database_url(self) -> str:
        """Helper to get Sync URL for Alembic migrations"""
        return self.DATABASE_URL.replace("postgresql+asyncpg", "postgresql")

    @validator("BACKEND_CORS_ORIGINS", pre=True)
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, str) and not v.startswith("["):
            return [i.strip() for i in v.split(",")]
        elif isinstance(v, (list, str)):
            return v
        raise ValueError(v)


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
