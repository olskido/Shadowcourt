// ============================================================
// Shadow Court — Solana Token Scanner
// Uses DexScreener API (free, no key needed) + Supabase caching
// Risk scoring focuses on BEHAVIORAL signals only (not age)
// ============================================================

import { supabase } from './supabase'

// ── Types ────────────────────────────────────────────────────

export interface TokenScanResult {
  symbol: string
  priceUsd: number | null
  liquidityUsd: number | null
  marketCap: number | null
  fdv: number | null
  volume24h: number | null
  buys24h: number | null
  sells24h: number | null
  priceChange24h: number | null
  riskScore: number        // 0-100
  riskFlags: string[]      // e.g. ["HEAVY SELLING", "MCAP/LIQ IMBALANCE"]
  pairUrl: string | null
  rawData: any             // full DexScreener pair for debugging
}

// ── Constants ────────────────────────────────────────────────

const DEXSCREENER_URL = 'https://api.dexscreener.com/latest/dex/tokens'
const SOLANA_CA_REGEX = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/
const CACHE_TTL_MS = 300_000 // 5 minutes
const RISK_BASE = 25

// ── Fallback result (when fetch fails or no pairs found) ─────

function fallbackResult(reason: string = 'NOT_LISTED_OR_TOO_NEW'): TokenScanResult {
  console.warn('[TokenScanner] Fallback triggered:', reason)
  return {
    symbol: 'UNKNOWN',
    priceUsd: null,
    liquidityUsd: null,
    marketCap: null,
    fdv: null,
    volume24h: null,
    buys24h: null,
    sells24h: null,
    priceChange24h: null,
    riskScore: 35,
    riskFlags: [reason],
    pairUrl: null,
    rawData: null,
  }
}

// ── CA Detection Helpers ─────────────────────────────────────

/** Validate whether a string is a Solana contract address */
export function isSolanaCA(input: string): boolean {
  return SOLANA_CA_REGEX.test(input.trim())
}

/** Extract a Solana CA from free-form text (returns first match or null) */
export function extractCA(input: string): string | null {
  const words = input.split(/\s+/)
  for (const word of words) {
    const clean = word.replace(/[^1-9A-HJ-NP-Za-km-z]/g, '')
    if (SOLANA_CA_REGEX.test(clean) && clean.length >= 32) return clean
  }
  return null
}

// ── Supabase Cache Layer ─────────────────────────────────────

/**
 * Try to get a cached scan result from Supabase.
 * Returns null if cache miss, expired, or Supabase unavailable.
 */
async function getCachedScan(ca: string): Promise<TokenScanResult | null> {
  if (!supabase) return null
  try {
    const { data, error } = await supabase
      .from('token_cache')
      .select('data, fetched_at')
      .eq('ca', ca)
      .single()

    if (error || !data) return null

    const fetchedAt = new Date(data.fetched_at).getTime()
    if (Date.now() - fetchedAt > CACHE_TTL_MS) return null // expired

    return data.data as TokenScanResult
  } catch {
    return null
  }
}

/** Upsert a scan result into the cache. Fire-and-forget. */
function upsertCache(ca: string, result: TokenScanResult): void {
  if (!supabase) return
    ; (async () => {
      try {
        await supabase
          .from('token_cache')
          .upsert(
            { ca, data: result, fetched_at: new Date().toISOString() },
            { onConflict: 'ca' }
          )
      } catch {
        // silently ignore cache write errors
      }
    })()
}

// ── Risk Scoring Engine ──────────────────────────────────────

/**
 * Compute risk score and flags based on BEHAVIORAL signals only.
 * Age is used only for a very light "BRAND NEW" flag (+10 max).
 */
function computeRisk(pair: any): { riskScore: number; riskFlags: string[] } {
  let score = RISK_BASE
  const flags: string[] = []

  const buys = pair.txns?.h24?.buys ?? 0
  const sells = pair.txns?.h24?.sells ?? 0
  const totalTxns = buys + sells
  const liquidityUsd = pair.liquidity?.usd ?? 0
  const marketCap = pair.marketCap ?? pair.fdv ?? 0
  const volume24h = pair.volume?.h24 ?? 0
  const priceChange24h = pair.priceChange?.h24 ?? 0

  // ── Heavy Selling: >75% of all txns are sells ──
  if (totalTxns > 0) {
    const sellRatio = sells / totalTxns
    if (sellRatio > 0.75) {
      score += 25
      flags.push('HEAVY SELLING')
    } else if (sellRatio > 0.70) {
      score += 18
      flags.push('EXTREME SELL PRESSURE')
    }
  }

  // ── MCAP/LIQ Imbalance: market cap wildly exceeds liquidity ──
  if (marketCap && liquidityUsd && marketCap > liquidityUsd * 80) {
    score += 22
    flags.push('MCAP/LIQ IMBALANCE')
  }

  // ── Pump/Dump Volatility: extreme 24h price swing ──
  const absChange = Math.abs(priceChange24h)
  if (absChange > 500) {
    score += 25
    flags.push('PUMP/DUMP VOLATILITY')
  } else if (absChange > 300) {
    score += 20
    flags.push('PUMP/DUMP VOLATILITY')
  }

  // ── Insane Volume on Low Liquidity ──
  if (liquidityUsd > 0 && volume24h > liquidityUsd * 15) {
    score += 18
    flags.push('INSANE VOL / LOW LIQ')
  }

  // ── Dead Pool: no one is trading despite liquidity ──
  if (liquidityUsd > 50_000 && volume24h < liquidityUsd * 0.05) {
    score += 12
    flags.push('DEAD POOL')
  }

  // ── Thin Liquidity: barely any exit liquidity ──
  if (liquidityUsd < 15_000 && liquidityUsd > 0) {
    score += 15
    flags.push('THIN LIQUIDITY')
  }

  // ── Brand New: light flag only (pairCreatedAt < 2 hours ago) ──
  if (pair.pairCreatedAt) {
    const ageHours = (Date.now() - pair.pairCreatedAt) / (1000 * 60 * 60)
    if (ageHours < 2) {
      score += 10
      flags.push('BRAND NEW')
    }
  }

  return {
    riskScore: Math.max(0, Math.min(100, score)),
    riskFlags: flags,
  }
}

// ── Main Scanner ─────────────────────────────────────────────

/**
 * Scan a Solana token by contract address.
 * Uses Supabase cache (5 min TTL) → DexScreener API → cache upsert.
 * Returns null-safe fallback on any failure.
 */
export async function scanSolanaToken(ca: string): Promise<TokenScanResult> {
  console.log('[TokenScanner] Scanning CA:', ca)

  // 1. Check cache first
  const cached = await getCachedScan(ca)
  if (cached) {
    console.log('[TokenScanner] Cache hit:', cached.symbol, 'Risk:', cached.riskScore)
    return cached
  }

  // 2. Fetch from DexScreener (confirmed working endpoint 2026)
  const url = `${DEXSCREENER_URL}/${ca}`
  let pairs: any[]
  try {
    const response = await fetch(url)
    if (!response.ok) {
      console.error('[TokenScanner] DexScreener fetch failed:', response.status, await response.text().catch(() => ''))
      return fallbackResult('API_ERROR_OR_NOT_FOUND')
    }

    const json = await response.json()
    pairs = json.pairs || []
  } catch (err) {
    console.error('[TokenScanner] Fetch error:', err)
    return fallbackResult('FETCH_ERROR')
  }

  if (pairs.length === 0) {
    console.warn('[TokenScanner] No pairs found for CA:', ca)
    return fallbackResult('NO_PAIRS_FOUND')
  }

  // 3. Sort by liquidity and take the top pair (usually main Raydium pool)
  const pair = pairs.sort(
    (a: any, b: any) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0)
  )[0]

  // 4. Compute behavioral risk
  const { riskScore, riskFlags } = computeRisk(pair)

  // 5. Build clean result
  const result: TokenScanResult = {
    symbol: pair.baseToken?.symbol ?? 'UNKNOWN',
    priceUsd: pair.priceUsd ? parseFloat(pair.priceUsd) : null,
    liquidityUsd: pair.liquidity?.usd ?? null,
    marketCap: pair.marketCap ?? null,
    fdv: pair.fdv ?? null,
    volume24h: pair.volume?.h24 ?? null,
    buys24h: pair.txns?.h24?.buys ?? null,
    sells24h: pair.txns?.h24?.sells ?? null,
    priceChange24h: pair.priceChange?.h24 ?? null,
    riskScore,
    riskFlags,
    pairUrl: pair.url ?? `https://dexscreener.com/solana/${ca}`,
    rawData: pair,
  }

  console.log('[TokenScanner] Scan complete:', result.symbol, '| Risk:', result.riskScore, '| Flags:', result.riskFlags)

  // 6. Write to cache (fire-and-forget)
  upsertCache(ca, result)

  return result
}

// ── Prompt Formatter ─────────────────────────────────────────

/**
 * Format a TokenScanResult into a text block for AI judge prompts.
 * Designed to give judges maximum signal in minimum tokens.
 */
export function formatScanForPrompt(r: TokenScanResult): string {
  const fmtUsd = (v: number | null, label: string) => {
    if (v === null) return `${label}: N/A`
    if (v >= 1_000_000) return `${label}: $${(v / 1_000_000).toFixed(2)}M`
    if (v >= 1_000) return `${label}: $${(v / 1_000).toFixed(1)}K`
    return `${label}: $${v.toFixed(0)}`
  }

  const flagStr = r.riskFlags.length > 0 ? r.riskFlags.join(', ') : 'None detected'
  const priceStr = r.priceUsd !== null
    ? (r.priceUsd < 0.001 ? r.priceUsd.toExponential(3) : r.priceUsd.toFixed(6))
    : 'N/A'
  const changeStr = r.priceChange24h !== null
    ? `${r.priceChange24h > 0 ? '+' : ''}${r.priceChange24h.toFixed(1)}%`
    : 'N/A'
  const txnStr = r.buys24h !== null && r.sells24h !== null
    ? `${r.buys24h} buys / ${r.sells24h} sells`
    : 'N/A'

  return `
=== ON-CHAIN TOKEN DATA (VERIFIED) ===
Token: $${r.symbol}
Price: $${priceStr}
Price Change 24h: ${changeStr}
${fmtUsd(r.marketCap, 'Market Cap')}
${fmtUsd(r.liquidityUsd, 'Liquidity')}
${fmtUsd(r.volume24h, '24h Volume')}
24h Transactions: ${txnStr}
Risk Score: ${r.riskScore}/100
Risk Flags: ${flagStr}
=== END ON-CHAIN DATA ===

Now judge this token based on the VERIFIED DATA above.`.trim()
}

/*
SUPABASE SQL — Run this in the SQL Editor to create the cache table:

CREATE TABLE IF NOT EXISTS token_cache (
  ca TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  fetched_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE token_cache ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public_rw" ON token_cache FOR ALL USING (true) WITH CHECK (true);
*/
