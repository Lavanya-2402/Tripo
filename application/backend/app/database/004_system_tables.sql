-- 004_system_tables.sql
-- System Audits and Logs

-- Table: system_logs
CREATE TABLE IF NOT EXISTS system_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    action VARCHAR(255) NOT NULL,
    status VARCHAR(50) NOT NULL,
    user_id UUID,
    ip_address VARCHAR(100),
    duration_ms INTEGER,
    details JSON,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_system_logs_action ON system_logs (action);
CREATE INDEX IF NOT EXISTS idx_system_logs_created_at ON system_logs (created_at);
