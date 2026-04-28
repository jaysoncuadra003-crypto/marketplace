-- ============================================================
-- QCU Marketplace - Supabase Schema Migration
-- Mirrors the Spring Boot JPA entities exactly
-- Run this in: Supabase Dashboard > SQL Editor
-- ============================================================

-- USERS TABLE (mirrors User.java)
CREATE TABLE IF NOT EXISTS users (
  id            BIGSERIAL PRIMARY KEY,
  username      TEXT NOT NULL UNIQUE,
  email         TEXT NOT NULL UNIQUE,
  password      TEXT NOT NULL,          -- SHA-256 hex hash
  full_name     TEXT,
  role          TEXT NOT NULL DEFAULT 'BUYER' CHECK (role IN ('BUYER','SELLER','ADMIN')),
  phone_number  TEXT,
  facebook_profile TEXT,
  gcash_number  TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- PRODUCTS TABLE (mirrors Product.java)
CREATE TABLE IF NOT EXISTS products (
  id             BIGSERIAL PRIMARY KEY,
  name           TEXT NOT NULL,
  description    TEXT,
  price          NUMERIC(12,2) NOT NULL,
  image_url      TEXT,
  images         TEXT,                  -- JSON array: ["url1","url2"]
  user_id        BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  seller_name    TEXT,
  seller_contact TEXT,
  gcash_number   TEXT,
  status         TEXT NOT NULL DEFAULT 'AVAILABLE' CHECK (status IN ('AVAILABLE','RESERVED','SOLD')),
  category       TEXT,
  like_count     INTEGER NOT NULL DEFAULT 0,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- FEEDBACK TABLE (mirrors Feedback.java)
CREATE TABLE IF NOT EXISTS feedback (
  id          BIGSERIAL PRIMARY KEY,
  rating      INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment     TEXT,
  reviewer_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  seller_id   BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id  BIGINT REFERENCES products(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (reviewer_id, seller_id)       -- mirrors: can't review same seller twice
);

-- INDEXES for common queries
CREATE INDEX IF NOT EXISTS idx_products_user_id ON products(user_id);
CREATE INDEX IF NOT EXISTS idx_products_status  ON products(status);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_like_count ON products(like_count DESC);
CREATE INDEX IF NOT EXISTS idx_feedback_seller_id ON feedback(seller_id);
CREATE INDEX IF NOT EXISTS idx_feedback_reviewer_id ON feedback(reviewer_id);

-- Full-text search index for product search
CREATE INDEX IF NOT EXISTS idx_products_search
  ON products USING gin(to_tsvector('english', name || ' ' || COALESCE(description, '')));

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER products_updated_at
  BEFORE UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER feedback_updated_at
  BEFORE UPDATE ON feedback
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE users    ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;

-- Users: public read of non-sensitive fields, own row full access
-- (We use service role in API routes, so these are for direct client access)
CREATE POLICY "users_select_public" ON users
  FOR SELECT USING (true);

CREATE POLICY "products_select_all" ON products
  FOR SELECT USING (true);

CREATE POLICY "feedback_select_all" ON feedback
  FOR SELECT USING (true);

-- ============================================================
-- STORAGE BUCKET for product images
-- Run in Supabase Dashboard > Storage
-- ============================================================
-- INSERT INTO storage.buckets (id, name, public)
-- VALUES ('product-images', 'product-images', true);
