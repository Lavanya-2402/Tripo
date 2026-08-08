-- 002_travel_tables.sql
-- Travel Orchestration, Itineraries, Bookings and Alerts

-- Table: traveler_profiles
CREATE TABLE IF NOT EXISTS traveler_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    traveler_type VARCHAR(20) NOT NULL DEFAULT 'solo',
    pace VARCHAR(20) NOT NULL DEFAULT 'moderate',
    budget_tier VARCHAR(20) NOT NULL DEFAULT 'mid_range',
    daily_budget_usd NUMERIC(10, 2) NOT NULL DEFAULT 200.00,
    cuisine_preferences JSONB DEFAULT '[]',
    dietary_restrictions JSONB DEFAULT '[]',
    accommodation_style VARCHAR(50) DEFAULT 'hotel',
    transport_preference VARCHAR(50) DEFAULT 'public_transit',
    accessibility_needs JSONB DEFAULT '[]',
    interests JSONB DEFAULT '[]',
    avoid JSONB DEFAULT '[]',
    home_airport VARCHAR(10),
    preferred_airlines JSONB DEFAULT '[]',
    seat_preference VARCHAR(20),
    home_currency VARCHAR(10) NOT NULL DEFAULT 'USD',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_traveler_profiles_user_id ON traveler_profiles (user_id);
CREATE INDEX IF NOT EXISTS idx_traveler_profiles_user_id ON traveler_profiles (user_id);

-- Table: itineraries
CREATE TABLE IF NOT EXISTS itineraries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    title VARCHAR(255) NOT NULL,
    destination VARCHAR(200) NOT NULL,
    origin VARCHAR(200),
    departure_date DATE NOT NULL,
    return_date DATE,
    travelers INTEGER NOT NULL DEFAULT 1,
    total_budget_usd NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    spent_usd NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    status VARCHAR(20) NOT NULL DEFAULT 'draft',
    version INTEGER NOT NULL DEFAULT 1,
    ai_reasoning TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_itineraries_user_id ON itineraries (user_id);

-- Table: itinerary_items
CREATE TABLE IF NOT EXISTS itinerary_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    itinerary_id UUID NOT NULL,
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
    price_usd NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    booking_status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    booking_reference VARCHAR(100),
    notes TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (itinerary_id) REFERENCES itineraries (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_itinerary_items_itinerary_id ON itinerary_items (itinerary_id);

-- Table: bookings
CREATE TABLE IF NOT EXISTS bookings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    itinerary_item_id UUID NOT NULL,
    user_id UUID NOT NULL,
    provider VARCHAR(100),
    external_reference VARCHAR(150),
    price_usd NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    confirmed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (itinerary_item_id) REFERENCES itinerary_items (id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_bookings_itinerary_item_id ON bookings (itinerary_item_id);
CREATE INDEX IF NOT EXISTS idx_bookings_user_id ON bookings (user_id);

-- Table: disruption_alerts
CREATE TABLE IF NOT EXISTS disruption_alerts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    itinerary_id UUID NOT NULL,
    affected_item_id UUID,
    disruption_type VARCHAR(30) NOT NULL,
    severity VARCHAR(20) NOT NULL,
    description TEXT NOT NULL,
    detected_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    resolved BOOLEAN NOT NULL DEFAULT FALSE,
    replan_suggested BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (itinerary_id) REFERENCES itineraries (id) ON DELETE CASCADE,
    FOREIGN KEY (affected_item_id) REFERENCES itinerary_items (id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_disruption_alerts_itinerary_id ON disruption_alerts (itinerary_id);

-- Table: wishlist_items
CREATE TABLE IF NOT EXISTS wishlist_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(50) NOT NULL, -- 'Hotel', 'Restaurant', 'Attraction'
    rating NUMERIC(2, 1) DEFAULT 5.0,
    location VARCHAR(255) NOT NULL,
    price_tier VARCHAR(10) DEFAULT '$$',
    emoji VARCHAR(10),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_wishlist_items_user_id ON wishlist_items (user_id);
