import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const hasSupabase = !!(SUPABASE_URL && SUPABASE_ANON_KEY);

if (!hasSupabase) {
  console.warn('[Supabase] Missing env vars — running in mock mode.');
}

export const supabase = hasSupabase
  ? createClient(SUPABASE_URL!, SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
    realtime: { params: { eventsPerSecond: 10 } },
  })
  : null as any; // safe — all functions guard with hasSupabase

// ── Types ────────────────────────────────────────────────────
export interface TrialRecord {
  id: string;
  created_at: string;
  case_input: string;
  final_verdict: string;
  final_confidence: number;
  summary: string | null;
  sentence: string | null;
  judge_vex_verdict: string | null;
  judge_vex_confidence: number | null;
  judge_vex_ruling: string | null;
  judge_cipher_verdict: string | null;
  judge_cipher_confidence: number | null;
  judge_cipher_ruling: string | null;
  judge_mara_verdict: string | null;
  judge_mara_confidence: number | null;
  judge_mara_ruling: string | null;
  court_mode: string;
  is_token_scan: boolean;
  token_symbol: string | null;
  session_id: string | null;
  submitter_name: string | null;
  appeal_of_id: string | null;
}

// ── Session ID ───────────────────────────────────────────────
export function getSessionId(): string {
  let sessionId = localStorage.getItem('sc_session_id');
  if (!sessionId) {
    sessionId = crypto.randomUUID();
    localStorage.setItem('sc_session_id', sessionId);
  }
  return sessionId;
}

// ── Save Trial ───────────────────────────────────────────────
export async function saveTrial(data: {
  case_input: string;
  final_verdict: string;
  final_confidence: number;
  summary?: string;
  sentence?: string;
  judge_vex?: { ruling: string; confidence: number; verdict?: string };
  judge_cipher?: { ruling: string; confidence: number; verdict?: string };
  judge_mara?: { ruling: string; confidence: number; verdict?: string };
  court_mode: string;
  is_token_scan: boolean;
  token_symbol?: string;
  submitter_name?: string;
  appeal_of_id?: string;
}): Promise<string | null> {
  if (!hasSupabase) return `local_${Date.now()}`;

  try {
    const payload = {
      case_input: data.case_input,
      final_verdict: data.final_verdict,
      final_confidence: data.final_confidence,
      summary: data.summary ?? null,
      sentence: data.sentence ?? null,
      judge_vex_ruling: data.judge_vex?.ruling ?? null,
      judge_vex_confidence: data.judge_vex?.confidence ?? null,
      judge_vex_verdict: data.judge_vex?.verdict ?? null,
      judge_cipher_ruling: data.judge_cipher?.ruling ?? null,
      judge_cipher_confidence: data.judge_cipher?.confidence ?? null,
      judge_cipher_verdict: data.judge_cipher?.verdict ?? null,
      judge_mara_ruling: data.judge_mara?.ruling ?? null,
      judge_mara_confidence: data.judge_mara?.confidence ?? null,
      judge_mara_verdict: data.judge_mara?.verdict ?? null,
      court_mode: data.court_mode,
      is_token_scan: data.is_token_scan,
      token_symbol: data.token_symbol ?? null,
      session_id: getSessionId(),
      submitter_name: data.submitter_name || null,
      appeal_of_id: data.appeal_of_id || null,
    };

    const { data: trial, error } = await supabase
      .from('trials')
      .insert(payload)
      .select('id')
      .single();

    if (error) {
      console.error('[Supabase] saveTrial error:', error.message);
      return null;
    }
    console.log('[Supabase] Trial saved:', trial?.id);
    return trial?.id ?? null;
  } catch (err) {
    console.error('[Supabase] saveTrial exception:', err);
    return null;
  }
}

// ── Save Appeal ──────────────────────────────────────────────
export async function saveAppeal(
  originalTrialId: string,
  newInput: string,
  result: { finalVerdict: string; finalConfidence: number; summary: string; sentence: string; judges: any[] },
  mode: string,
  submitterName: string
): Promise<string | null> {
  return saveTrial({
    case_input: newInput,
    final_verdict: result.finalVerdict,
    final_confidence: result.finalConfidence,
    summary: result.summary,
    sentence: result.sentence,
    judge_vex: result.judges[0] ? { ruling: result.judges[0].ruling, confidence: result.judges[0].confidence, verdict: result.judges[0].verdict } : undefined,
    judge_cipher: result.judges[1] ? { ruling: result.judges[1].ruling, confidence: result.judges[1].confidence, verdict: result.judges[1].verdict } : undefined,
    judge_mara: result.judges[2] ? { ruling: result.judges[2].ruling, confidence: result.judges[2].confidence, verdict: result.judges[2].verdict } : undefined,
    court_mode: mode,
    is_token_scan: false,
    submitter_name: submitterName,
    appeal_of_id: originalTrialId,
  });
}

// ── Get Recent Trials ────────────────────────────────────────
export async function getRecentTrials(limit = 10): Promise<TrialRecord[]> {
  if (!hasSupabase) return [];
  try {
    const { data, error } = await supabase
      .from('trials')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) {
      console.error('[Supabase] getRecentTrials error:', error.message);
      return [];
    }
    return (data as TrialRecord[]) || [];
  } catch {
    return [];
  }
}

// ── Get Leaderboard ──────────────────────────────────────────
export async function getLeaderboard(): Promise<{
  topGuilty: TrialRecord[];
  topLegit: TrialRecord[];
  topSubmitters: { session_id: string; submitter_name: string; case_count: number }[];
  rugOfWeek: TrialRecord | null;
}> {
  if (!hasSupabase) return { topGuilty: [], topLegit: [], topSubmitters: [], rugOfWeek: null };

  try {
    const [guiltyRes, legitRes, submittersRes, rowRes] = await Promise.all([
      supabase
        .from('trials')
        .select('*')
        .eq('final_verdict', 'GUILTY')
        .order('final_confidence', { ascending: false })
        .limit(10),
      supabase
        .from('trials')
        .select('*')
        .eq('final_verdict', 'LEGIT')
        .order('final_confidence', { ascending: false })
        .limit(5),
      supabase.rpc('get_top_submitters').then((res: any) => {
        if (res.error) { console.error('[Supabase] RPC error:', res.error.message); return { data: [] }; }
        return res;
      }).catch(() => ({ data: [] })),
      supabase
        .from('trials')
        .select('*')
        .eq('final_verdict', 'GUILTY')
        .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
        .order('final_confidence', { ascending: false })
        .limit(1)
        .single()
        .then((res: any) => {
          if (res.error) return { data: null };
          return res;
        })
        .catch(() => ({ data: null })),
    ]);

    return {
      topGuilty: (guiltyRes.data as TrialRecord[]) || [],
      topLegit: (legitRes.data as TrialRecord[]) || [],
      topSubmitters: (submittersRes.data as any[]) || [],
      rugOfWeek: (rowRes.data as TrialRecord) ?? null,
    };
  } catch {
    return { topGuilty: [], topLegit: [], topSubmitters: [], rugOfWeek: null };
  }
}

// ── Get Analytics ────────────────────────────────────────────
export interface AnalyticsData {
  total: number;
  guilty: number;
  legit: number;
  suspicious: number;
  avgConf: number;
  corruptionIndex: number;
  recentTrials: TrialRecord[];
  dailyChart: { date: string; guilty: number; legit: number; suspicious: number }[];
}

function getMockAnalytics(): AnalyticsData {
  const mockRecent: TrialRecord[] = Array.from({ length: 5 }, (_, i) => ({
    id: `mock_${i}`,
    created_at: new Date(Date.now() - i * 3600000).toISOString(),
    case_input: ['Dev wallet holds 95% of supply, LP unlocked', 'Transparent team, audit passed, LP locked 1yr', 'NFT project with hidden mint function detected', 'Community-driven token with on-chain governance', 'Anonymous team, copy-paste contract from etherscan'][i],
    final_verdict: ['GUILTY', 'LEGIT', 'GUILTY', 'LEGIT', 'SUSPICIOUS'][i],
    final_confidence: [92, 85, 88, 79, 65][i],
    summary: 'Mock trial data — connect Supabase for live results.',
    sentence: null,
    judge_vex_verdict: null, judge_vex_confidence: null, judge_vex_ruling: null,
    judge_cipher_verdict: null, judge_cipher_confidence: null, judge_cipher_ruling: null,
    judge_mara_verdict: null, judge_mara_confidence: null, judge_mara_ruling: null,
    court_mode: 'shadow',
    is_token_scan: false,
    token_symbol: ['$RUGME', null, '$FAKEART', null, '$ANON'][i],
    session_id: null,
    submitter_name: ['CryptoSleuth', 'Anonymous', 'RugReporter', 'DeFiDegen', 'Anonymous'][i],
    appeal_of_id: null,
  }));

  const mockDailyChart = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (13 - i));
    return {
      date: d.toISOString().slice(0, 10),
      guilty: Math.floor(Math.random() * 8) + 3,
      legit: Math.floor(Math.random() * 4) + 1,
      suspicious: Math.floor(Math.random() * 3),
    };
  });

  return {
    total: 247, guilty: 163, legit: 54, suspicious: 30,
    avgConf: 78, corruptionIndex: 66,
    recentTrials: mockRecent,
    dailyChart: mockDailyChart,
  };
}

export async function getAnalytics(): Promise<AnalyticsData> {
  if (!hasSupabase) return getMockAnalytics();

  try {
    const [countRes, verdictsRes, confidencesRes, recentRes, dailyRes] = await Promise.all([
      supabase.from('trials').select('*', { count: 'exact', head: true }),
      supabase.from('trials').select('final_verdict'),
      supabase.from('trials').select('final_confidence'),
      supabase.from('trials').select('*').order('created_at', { ascending: false }).limit(8),
      supabase.from('trials').select('created_at, final_verdict')
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
        .order('created_at', { ascending: true }),
    ]);

    const total = countRes.count || 0;
    const verdicts = verdictsRes.data || [];
    const confidences = confidencesRes.data || [];

    const guilty = verdicts.filter((v: any) => v.final_verdict === 'GUILTY').length;
    const legit = verdicts.filter((v: any) => v.final_verdict === 'LEGIT').length;
    const suspicious = verdicts.filter((v: any) => v.final_verdict === 'SUSPICIOUS').length;

    const avgConf = confidences.length > 0
      ? Math.round(confidences.reduce((s: number, r: any) => s + (r.final_confidence || 0), 0) / confidences.length)
      : 0;

    // Build daily chart
    const dailyMap: Record<string, { guilty: number; legit: number; suspicious: number }> = {};
    (dailyRes.data || []).forEach((r: any) => {
      const day = r.created_at.slice(0, 10);
      if (!dailyMap[day]) dailyMap[day] = { guilty: 0, legit: 0, suspicious: 0 };
      if (r.final_verdict === 'GUILTY') dailyMap[day].guilty++;
      else if (r.final_verdict === 'LEGIT') dailyMap[day].legit++;
      else dailyMap[day].suspicious++;
    });

    return {
      total,
      guilty,
      legit,
      suspicious,
      avgConf,
      corruptionIndex: total > 0 ? Math.round((guilty / total) * 100) : 0,
      recentTrials: (recentRes.data as TrialRecord[]) || [],
      dailyChart: Object.entries(dailyMap).map(([date, counts]) => ({ date, ...counts })).slice(-14),
    };
  } catch (err) {
    console.error('[Supabase] getAnalytics error:', err);
    return getMockAnalytics();
  }
}

// ── Realtime ─────────────────────────────────────────────────
export function subscribeToLiveUpdates(callback: (payload: any) => void) {
  if (!hasSupabase) return null as any;
  return supabase
    .channel('trials-changes')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'trials' }, callback)
    .subscribe((status: string) => {
      console.log('[Supabase] Realtime status:', status);
    });
}
