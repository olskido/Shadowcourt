-- ==========================================
-- SHADOW COURT HUB - PRO KILLER UPDATE SQL
-- Run this in the Supabase SQL Editor
-- ==========================================

-- 1. Update the trials table with new columns
ALTER TABLE trials 
ADD COLUMN IF NOT EXISTS appeal_of_id UUID REFERENCES trials(id),
ADD COLUMN IF NOT EXISTS is_sealed BOOLEAN DEFAULT false;

-- 2. Create the Daily Digest Subscriptions Table
CREATE TABLE IF NOT EXISTS daily_digest_subs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS for digest
ALTER TABLE daily_digest_subs ENABLE ROW LEVEL SECURITY;

-- Allow public insert to digest
DROP POLICY IF EXISTS "Allow public insert to digest" ON daily_digest_subs;
CREATE POLICY "Allow public insert to digest" 
ON daily_digest_subs FOR INSERT 
WITH CHECK (true);

-- 3. Update get_top_submitters to ignore sealed cases
CREATE OR REPLACE FUNCTION get_top_submitters()
RETURNS TABLE (session_id TEXT, case_count BIGINT)
LANGUAGE sql
AS $$
  SELECT session_id, COUNT(*) as case_count
  FROM trials
  WHERE is_sealed = false
  GROUP BY session_id
  ORDER BY case_count DESC
  LIMIT 10;
$$;

-- 4. Update get_rug_of_week to ignore sealed cases
CREATE OR REPLACE FUNCTION get_rug_of_week()
RETURNS SETOF trials
LANGUAGE sql
AS $$
  SELECT *
  FROM trials
  WHERE final_verdict = 'GUILTY'
    AND is_sealed = false
    AND created_at >= NOW() - INTERVAL '7 days'
  ORDER BY final_confidence DESC
  LIMIT 1;
$$;

-- 5. Update get_corruption_index to ignore sealed cases
CREATE OR REPLACE FUNCTION get_corruption_index()
RETURNS INTEGER
LANGUAGE sql
AS $$
  SELECT 
    CASE 
      WHEN COUNT(*) = 0 THEN 0
      ELSE ROUND((COUNT(*) FILTER (WHERE final_verdict = 'GUILTY')::NUMERIC / COUNT(*)::NUMERIC) * 100)::INTEGER
    END
  FROM trials
  WHERE is_sealed = false;
$$;
