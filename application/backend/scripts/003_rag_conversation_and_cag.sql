-- ==========================================
-- FILE: 001_rag_conversation_and_cag.sql
-- DESCRIPTION: Tables owned by the standalone rag_application service (conversation
--              history, CAG knowledge packs). Run against the SAME database as
--              Tripo's own scripts/001_common_and_master_data.sql and
--              scripts/002_travel_planning.sql — this script only adds new tables,
--              it never touches a table Tripo owns (users, itineraries, bookings, ...).
-- ==========================================

SET client_min_messages TO WARNING;

-- 1. CONVERSATION SESSIONS
CREATE TABLE IF NOT EXISTS conversation_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conversation_sessions_user_id ON conversation_sessions(user_id);

DROP TRIGGER IF EXISTS trg_conversation_sessions_updated_at ON conversation_sessions;
CREATE TRIGGER trg_conversation_sessions_updated_at BEFORE UPDATE ON conversation_sessions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 2. CONVERSATION MESSAGES
CREATE TABLE IF NOT EXISTS conversation_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES conversation_sessions(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL,
    content TEXT NOT NULL,
    citations JSONB DEFAULT '[]'::jsonb,
    generation_path VARCHAR(20),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conversation_messages_session_id ON conversation_messages(session_id);
CREATE INDEX IF NOT EXISTS idx_conversation_messages_created_at ON conversation_messages(session_id, created_at);

-- 3. CAG CONTEXTS
CREATE TABLE IF NOT EXISTS cag_contexts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(150) UNIQUE NOT NULL,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    questions JSONB DEFAULT '[]'::jsonb,
    metadata JSONB DEFAULT '{}'::jsonb,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    version INTEGER DEFAULT 1 NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cag_contexts_active ON cag_contexts(is_active) WHERE is_active = TRUE;

DROP TRIGGER IF EXISTS trg_cag_contexts_updated_at ON cag_contexts;
CREATE TRIGGER trg_cag_contexts_updated_at BEFORE UPDATE ON cag_contexts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
