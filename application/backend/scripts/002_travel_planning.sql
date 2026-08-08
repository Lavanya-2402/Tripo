-- ==========================================
-- FILE: 002_travel_planning.sql
-- DESCRIPTION: Travel planning domain tables (profiles, itineraries, bookings, disruptions).
-- ==========================================

SET client_min_messages TO WARNING;

-- 1. TRAVELER PROFILES
CREATE TABLE IF NOT EXISTS traveler_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    traveler_type VARCHAR(20) DEFAULT 'SOLO' NOT NULL,
    pace VARCHAR(20) DEFAULT 'MODERATE' NOT NULL,
    budget_tier VARCHAR(20) DEFAULT 'MID_RANGE' NOT NULL,
    daily_budget_usd NUMERIC(10, 2) DEFAULT 200 NOT NULL,
    cuisine_preferences JSONB DEFAULT '[]'::jsonb,
    dietary_restrictions JSONB DEFAULT '[]'::jsonb,
    accommodation_style VARCHAR(50) DEFAULT 'hotel',
    transport_preference VARCHAR(50) DEFAULT 'public_transit',
    accessibility_needs JSONB DEFAULT '[]'::jsonb,
    interests JSONB DEFAULT '[]'::jsonb,
    avoid JSONB DEFAULT '[]'::jsonb,
    home_airport VARCHAR(10),
    preferred_airlines JSONB DEFAULT '[]'::jsonb,
    seat_preference VARCHAR(20),
    home_currency VARCHAR(10) DEFAULT 'USD' NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_traveler_profiles_user_id ON traveler_profiles(user_id);

DROP TRIGGER IF EXISTS trg_traveler_profiles_updated_at ON traveler_profiles;
CREATE TRIGGER trg_traveler_profiles_updated_at BEFORE UPDATE ON traveler_profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 2. ITINERARIES
CREATE TABLE IF NOT EXISTS itineraries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    destination VARCHAR(200) NOT NULL,
    origin VARCHAR(200),
    departure_date DATE NOT NULL,
    return_date DATE,
    travelers INTEGER DEFAULT 1 NOT NULL,
    total_budget_usd NUMERIC(12, 2) DEFAULT 0 NOT NULL,
    spent_usd NUMERIC(12, 2) DEFAULT 0 NOT NULL,
    status VARCHAR(20) DEFAULT 'draft' NOT NULL,
    version INTEGER DEFAULT 1 NOT NULL,
    ai_reasoning TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_itineraries_user_id ON itineraries(user_id);
CREATE INDEX IF NOT EXISTS idx_itineraries_status ON itineraries(status);

DROP TRIGGER IF EXISTS trg_itineraries_updated_at ON itineraries;
CREATE TRIGGER trg_itineraries_updated_at BEFORE UPDATE ON itineraries
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 3. ITINERARY ITEMS
CREATE TABLE IF NOT EXISTS itinerary_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    itinerary_id UUID NOT NULL REFERENCES itineraries(id) ON DELETE CASCADE,
    day INTEGER NOT NULL,
    time_slot VARCHAR(20) NOT NULL,
    start_time TIME,
    end_time TIME,
    category VARCHAR(30) NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    location VARCHAR(255),
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    price_usd NUMERIC(10, 2) DEFAULT 0 NOT NULL,
    booking_status VARCHAR(20) DEFAULT 'DRAFT' NOT NULL,
    booking_reference VARCHAR(100),
    notes TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_itinerary_items_itinerary_id ON itinerary_items(itinerary_id);
CREATE INDEX IF NOT EXISTS idx_itinerary_items_day ON itinerary_items(itinerary_id, day);

DROP TRIGGER IF EXISTS trg_itinerary_items_updated_at ON itinerary_items;
CREATE TRIGGER trg_itinerary_items_updated_at BEFORE UPDATE ON itinerary_items
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 4. BOOKINGS
CREATE TABLE IF NOT EXISTS bookings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    itinerary_item_id UUID NOT NULL REFERENCES itinerary_items(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider VARCHAR(100),
    external_reference VARCHAR(150),
    price_usd NUMERIC(10, 2) DEFAULT 0 NOT NULL,
    status VARCHAR(20) DEFAULT 'DRAFT' NOT NULL,
    confirmed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bookings_itinerary_item_id ON bookings(itinerary_item_id);
CREATE INDEX IF NOT EXISTS idx_bookings_user_id ON bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);

DROP TRIGGER IF EXISTS trg_bookings_updated_at ON bookings;
CREATE TRIGGER trg_bookings_updated_at BEFORE UPDATE ON bookings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 5. DISRUPTION ALERTS
CREATE TABLE IF NOT EXISTS disruption_alerts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    itinerary_id UUID NOT NULL REFERENCES itineraries(id) ON DELETE CASCADE,
    affected_item_id UUID REFERENCES itinerary_items(id) ON DELETE SET NULL,
    disruption_type VARCHAR(30) NOT NULL,
    severity VARCHAR(20) NOT NULL,
    description TEXT NOT NULL,
    detected_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    resolved BOOLEAN DEFAULT FALSE,
    replan_suggested BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_disruption_alerts_itinerary_id ON disruption_alerts(itinerary_id);
CREATE INDEX IF NOT EXISTS idx_disruption_alerts_unresolved ON disruption_alerts(itinerary_id) WHERE resolved = FALSE;
