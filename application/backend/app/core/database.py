import logging
import ssl
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from app.core.config import Settings
from app.models.base import Base

logger = logging.getLogger(__name__)

settings = Settings()

# Create a custom SSL context that skips verification to avoid timeout issues in dev/neon.tech
ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

connect_args = {
    "timeout": 30
}

if "postgresql" in settings.asyncpg_url:
    connect_args["statement_cache_size"] = 0
    if "ssl=require" in settings.asyncpg_url or "neon.tech" in settings.asyncpg_url:
        connect_args["ssl"] = ctx

engine = create_async_engine(
    settings.asyncpg_url, 
    echo=settings.DEBUG,
    connect_args=connect_args
)

AsyncSessionLocal = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)

# Alias for worker usage to be explicit
async_session_maker = AsyncSessionLocal

from sqlalchemy import text

async def init_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        try:
            await conn.execute(text("ALTER TABLE conversation_sessions ADD COLUMN IF NOT EXISTS summary TEXT DEFAULT '';"))
            await conn.execute(text("ALTER TABLE conversation_messages ADD COLUMN IF NOT EXISTS audio_url VARCHAR(1024);"))
            await conn.execute(text("ALTER TABLE conversation_messages ADD COLUMN IF NOT EXISTS image_url VARCHAR(1024);"))
            await conn.execute(text("""
                CREATE TABLE IF NOT EXISTS message_attachments (
                    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
                    message_id UUID NOT NULL REFERENCES conversation_messages(id) ON DELETE CASCADE,
                    file_type VARCHAR(50) NOT NULL,
                    file_url VARCHAR(1024) NOT NULL,
                    file_key VARCHAR(512),
                    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
                );
            """))
            await conn.execute(text("CREATE INDEX IF NOT EXISTS idx_message_attachments_message_id ON message_attachments (message_id);"))

            # Cancellation & refund audit trail (POLICY 5, 21.4) added to an existing bookings table.
            await conn.execute(text("ALTER TABLE bookings ADD COLUMN IF NOT EXISTS is_non_refundable_rate BOOLEAN NOT NULL DEFAULT FALSE;"))
            await conn.execute(text("ALTER TABLE bookings ADD COLUMN IF NOT EXISTS tripo_service_fee_usd NUMERIC(10,2) NOT NULL DEFAULT 0;"))
            await conn.execute(text("ALTER TABLE bookings ADD COLUMN IF NOT EXISTS cancellation_status VARCHAR(20) NOT NULL DEFAULT 'NONE';"))
            await conn.execute(text("ALTER TABLE bookings ADD COLUMN IF NOT EXISTS cancellation_requested_at TIMESTAMP WITH TIME ZONE;"))
            await conn.execute(text("ALTER TABLE bookings ADD COLUMN IF NOT EXISTS cancellation_rule_applied VARCHAR(50);"))
            await conn.execute(text("ALTER TABLE bookings ADD COLUMN IF NOT EXISTS cancellation_penalty_usd NUMERIC(10,2);"))
            await conn.execute(text("ALTER TABLE bookings ADD COLUMN IF NOT EXISTS refund_status VARCHAR(30) NOT NULL DEFAULT 'NOT_APPLICABLE';"))
            await conn.execute(text("ALTER TABLE bookings ADD COLUMN IF NOT EXISTS eligible_refund_usd NUMERIC(10,2);"))
            await conn.execute(text("ALTER TABLE bookings ADD COLUMN IF NOT EXISTS final_refund_usd NUMERIC(10,2);"))
            await conn.execute(text("ALTER TABLE bookings ADD COLUMN IF NOT EXISTS policy_version VARCHAR(50);"))
            await conn.execute(text("ALTER TABLE bookings ADD COLUMN IF NOT EXISTS decision_source VARCHAR(30);"))
            await conn.execute(text("ALTER TABLE bookings ADD COLUMN IF NOT EXISTS decision_reviewer_id UUID;"))
            await conn.execute(text("ALTER TABLE bookings ADD COLUMN IF NOT EXISTS decision_reason TEXT;"))
            await conn.execute(text("ALTER TABLE bookings ADD COLUMN IF NOT EXISTS decision_at TIMESTAMP WITH TIME ZONE;"))

            # Re-planning latency tracking (REQUIREMENT.md <1min KPI) added to an existing disruption_alerts table.
            await conn.execute(text("ALTER TABLE disruption_alerts ADD COLUMN IF NOT EXISTS resolved_at TIMESTAMP WITH TIME ZONE;"))
        except Exception as e:
            logger.warning(f"Alter schema statement skipped: {e}")

async def close_db():
    await engine.dispose()

async def get_session() -> AsyncSession:
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()
