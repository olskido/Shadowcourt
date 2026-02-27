-- ==========================================
-- SHADOW COURT HUB - SUPABASE SETUP SCRIPT
-- Run this entire script in the Supabase SQL Editor
-- ==========================================

-- 1. Create the trials table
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
    court_mode TEXT NOT NULL,
    is_token_scan BOOLEAN DEFAULT false,
    token_symbol TEXT,
    session_id TEXT NOT NULL
);

-- 2. Enable Row Level Security (RLS)
ALTER TABLE trials ENABLE ROW LEVEL SECURITY;

-- 3. Create RLS Policies (Public Read/Insert)
-- Drop existing first to avoid errors if re-running
DROP POLICY IF EXISTS "Allow public read access" ON trials;
DROP POLICY IF EXISTS "Allow public insert access" ON trials;

CREATE POLICY "Allow public read access" 
ON trials FOR SELECT 
USING (true);

CREATE POLICY "Allow public insert access" 
ON trials FOR INSERT 
WITH CHECK (true);

-- 4. Enable Realtime for the trials table
-- (This ensures the subscribeToLiveUpdates channel works)
ALTER PUBLICATION supabase_realtime ADD TABLE trials;

-- ==========================================
-- RPC FUNCTIONS (Used by Leaderboard & Analytics)
-- ==========================================

-- 5. get_top_submitters
-- Returns the highest frequency session_ids and their case count
CREATE OR REPLACE FUNCTION get_top_submitters()
RETURNS TABLE (session_id TEXT, case_count BIGINT)
LANGUAGE sql
AS $$
  SELECT session_id, COUNT(*) as case_count
  FROM trials
  GROUP BY session_id
  ORDER BY case_count DESC
  LIMIT 10;
$$;

-- 6. get_rug_of_week
-- Returns the highest confidence 'GUILTY' verdict from the last 7 days
CREATE OR REPLACE FUNCTION get_rug_of_week()
RETURNS SETOF trials
LANGUAGE sql
AS $$
  SELECT *
  FROM trials
  WHERE final_verdict = 'GUILTY'
    AND created_at >= NOW() - INTERVAL '7 days'
  ORDER BY final_confidence DESC
  LIMIT 1;
$$;

-- 7. get_corruption_index
-- Returns the percentage of cases that are GUILTY (0-100)
CREATE OR REPLACE FUNCTION get_corruption_index()
RETURNS INTEGER
LANGUAGE sql
AS $$
  SELECT 
    CASE 
      WHEN COUNT(*) = 0 THEN 0
      ELSE ROUND((COUNT(*) FILTER (WHERE final_verdict = 'GUILTY')::NUMERIC / COUNT(*)::NUMERIC) * 100)::INTEGER
    END
  FROM trials;
$$;

-- ==========================================
-- DONE! ⚖️ The Court is now ready.
-- ==========================================
