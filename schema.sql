-- =============================================================================
-- FreshBridge – AlloyDB Schema Setup
-- Run this in your AlloyDB instance (psql or Cloud Shell)
-- =============================================================================

-- ─────────────────────────────────────────────────────────────────────────────
-- 0. Extensions  (AlloyDB already ships with these; run once)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS vector;           -- pgvector: <=> cosine distance
CREATE EXTENSION IF NOT EXISTS google_ml_integration; -- embedding() + ai.if()


-- ─────────────────────────────────────────────────────────────────────────────
-- 1. Users
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
    user_id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    google_sub           TEXT UNIQUE NOT NULL,          -- Google OAuth "sub" claim
    email                TEXT UNIQUE NOT NULL,
    name                 TEXT NOT NULL,
    avatar_url           TEXT,
    posts_count          INT NOT NULL DEFAULT 0,
    claimed_count        INT NOT NULL DEFAULT 0,
    sustainability_score INT NOT NULL DEFAULT 0,        -- +5 per claim
    last_login           TIMESTAMPTZ DEFAULT NOW(),
    created_at           TIMESTAMPTZ DEFAULT NOW()
);


-- ─────────────────────────────────────────────────────────────────────────────
-- 2. Food Listings
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS food_items (
    food_id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id          UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    name             TEXT NOT NULL,
    image_url        TEXT,
    type             TEXT NOT NULL CHECK (type IN ('veg', 'nonveg')),
    serves           INT NOT NULL DEFAULT 1,
    location         TEXT,
    expires_at       TIMESTAMPTZ,                        -- when food expires / pickup deadline
    posted_by_name   TEXT,                               -- denormalised for fast reads
    posted_by_avatar TEXT,
    description      TEXT,
    notes            TEXT,
    available        BOOLEAN NOT NULL DEFAULT TRUE,
    food_vector      VECTOR(768),                        -- text-embedding-005 dim = 768
    created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- Index for fast vector search
CREATE INDEX IF NOT EXISTS food_items_vector_idx
    ON food_items USING ivfflat (food_vector vector_cosine_ops)
    WITH (lists = 100);

-- Index for standard filters
CREATE INDEX IF NOT EXISTS food_items_available_idx ON food_items (available, expires_at DESC);
CREATE INDEX IF NOT EXISTS food_items_user_idx      ON food_items (user_id);


-- ─────────────────────────────────────────────────────────────────────────────
-- 3. Food Requests / Reservations
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS food_requests (
    request_id   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    food_id      UUID NOT NULL REFERENCES food_items(food_id) ON DELETE CASCADE,
    requester_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    message      TEXT,
    status       TEXT NOT NULL DEFAULT 'pending'     -- 'pending' | 'accepted' | 'rejected'
                 CHECK (status IN ('pending', 'accepted', 'rejected')),
    created_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS food_requests_food_idx      ON food_requests (food_id);
CREATE INDEX IF NOT EXISTS food_requests_requester_idx ON food_requests (requester_id);


-- ─────────────────────────────────────────────────────────────────────────────
-- 4. Notifications
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
    notification_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    message         TEXT NOT NULL,
    type            TEXT NOT NULL DEFAULT 'info'
                    CHECK (type IN ('accepted', 'requested', 'expiring', 'confirmed', 'info')),
    read            BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS notifications_user_idx ON notifications (user_id, created_at DESC);


-- ─────────────────────────────────────────────────────────────────────────────
-- 5. Chat Messages
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS chat_messages (
    message_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    food_id    UUID NOT NULL REFERENCES food_items(food_id) ON DELETE CASCADE,
    sender_id  UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    text       TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS chat_messages_food_idx ON chat_messages (food_id, created_at ASC);


-- ─────────────────────────────────────────────────────────────────────────────
-- 6. Grant vertex_ai_user role so AlloyDB can call Gemini for embeddings
--    (Run as superuser / postgres)
-- ─────────────────────────────────────────────────────────────────────────────
-- GRANT EXECUTE ON FUNCTION embedding TO postgres;
-- (Usually pre-granted; uncomment if you get permission errors)


-- ─────────────────────────────────────────────────────────────────────────────
-- 7. Quick verification queries
-- ─────────────────────────────────────────────────────────────────────────────
-- Test embedding function works:
-- SELECT embedding('text-embedding-005', 'veg biryani with fresh vegetables');

-- Test ai.if works:
-- SELECT ai.if(
--     prompt   => 'Does "Veg Biryani" match "Indian vegetarian food"?',
--     model_id => 'gemini-2.0-flash-lite'
-- );
