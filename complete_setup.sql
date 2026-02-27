-- ============================================================
-- SHADOW COURT HUB — COMPLETE DATABASE SETUP
-- Run this ENTIRE script in the Supabase SQL Editor
-- Safe to re-run: uses CREATE IF NOT EXISTS + OR REPLACE
-- ============================================================

-- ── 1. TRIALS TABLE ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS trials (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    case_input TEXT NOT NULL,
    final_verdict TEXT NOT NULL,
    final_confidence INTEGER NOT NULL,
    summary TEXT,
    sentence TEXT,
    judge_vex_ruling TEXT,
    judge_vex_confidence INTEGER,
    judge_cipher_ruling TEXT,
    judge_cipher_confidence INTEGER,
    judge_mara_ruling TEXT,
    judge_mara_confidence INTEGER,
    court_mode TEXT NOT NULL DEFAULT 'standard',
    is_token_scan BOOLEAN DEFAULT false,
    token_symbol TEXT,
    session_id TEXT NOT NULL DEFAULT 'anon'
);

-- ── 2. ADD COLUMNS (Appeal System + Sealed Mode) ─────────────
-- These are added with IF NOT EXISTS to avoid errors on re-run
ALTER TABLE trials ADD COLUMN IF NOT EXISTS is_sealed BOOLEAN DEFAULT false;
ALTER TABLE trials ADD COLUMN IF NOT EXISTS appeal_of_id UUID REFERENCES trials(id) ON DELETE SET NULL;

-- ── 3. DAILY DIGEST SUBSCRIBERS TABLE ───────────────────────
CREATE TABLE IF NOT EXISTS daily_digest_subs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    email TEXT UNIQUE NOT NULL
);

-- ── 4. ROW LEVEL SECURITY ───────────────────────────────────
ALTER TABLE trials ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_digest_subs ENABLE ROW LEVEL SECURITY;

-- Drop and recreate policies cleanly
DROP POLICY IF EXISTS "Allow public read access" ON trials;
DROP POLICY IF EXISTS "Allow public insert access" ON trials;
DROP POLICY IF EXISTS "Allow public read digest" ON daily_digest_subs;
DROP POLICY IF EXISTS "Allow public insert digest" ON daily_digest_subs;

-- Trials: anyone can read and insert
CREATE POLICY "Allow public read access"
    ON trials FOR SELECT USING (true);

CREATE POLICY "Allow public insert access"
    ON trials FOR INSERT WITH CHECK (true);

-- Daily Digest: anyone can insert (subscribe), only service role reads
CREATE POLICY "Allow public insert digest"
    ON daily_digest_subs FOR INSERT WITH CHECK (true);

-- ── 5. REALTIME ─────────────────────────────────────────────
-- Enable realtime for trials
ALTER PUBLICATION supabase_realtime ADD TABLE trials;

-- ── 6. RPC: get_top_submitters ───────────────────────────────
CREATE OR REPLACE FUNCTION get_top_submitters()
RETURNS TABLE (session_id TEXT, case_count BIGINT)
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT session_id, COUNT(*) as case_count
  FROM trials
  WHERE is_sealed IS NOT TRUE
  GROUP BY session_id
  ORDER BY case_count DESC
  LIMIT 10;
$$;

-- ── 7. RPC: get_rug_of_week ──────────────────────────────────
CREATE OR REPLACE FUNCTION get_rug_of_week()
RETURNS SETOF trials
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT *
  FROM trials
  WHERE final_verdict = 'GUILTY'
    AND is_sealed IS NOT TRUE
    AND created_at >= NOW() - INTERVAL '7 days'
  ORDER BY final_confidence DESC
  LIMIT 1;
$$;

-- ── 8. RPC: get_corruption_index ─────────────────────────────
CREATE OR REPLACE FUNCTION get_corruption_index()
RETURNS INTEGER
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT
    CASE
      WHEN COUNT(*) = 0 THEN 0
      ELSE ROUND(
        (COUNT(*) FILTER (WHERE final_verdict = 'GUILTY')::NUMERIC
        / COUNT(*)::NUMERIC) * 100
      )::INTEGER
    END
  FROM trials
  WHERE is_sealed IS NOT TRUE;
$$;

-- ── DONE ─────────────────────────────────────────────────────
-- ⚖️ Shadow Court Hub database is ready.
-- All tables, RLS policies, and RPC functions are set up.
