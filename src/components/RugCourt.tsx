import { useState, useRef, useEffect } from 'react'
import { runTrial, type TrialResult, type JudgeResult } from '../lib/agents'
import { saveTrial, saveAppeal, getRecentTrials, getSessionId, type TrialRecord } from '../lib/supabase'
import { scanSolanaToken, extractCA, isSolanaCA, type TokenScanResult, formatScanForPrompt } from '../lib/tokenScanner'
import { generateCertificate } from './Certificate/certificateGenerator'
import VerdictStamp from './VerdictStamp'
import './RugCourt.css'

interface RugCourtProps {
  onVerdictReady: (result: TrialResult, input: string) => void
  onGoToCounsel: () => void
  onNewCase: () => void
}

type Phase = 'idle' | 'scanning' | 'judging' | 'complete'

export type CourtMode = 'street' | 'shadow' | 'supreme' | 'clown'

const COURT_MODES: { id: CourtMode; label: string; icon: string; desc: string; color: string }[] = [
  { id: 'street', label: 'STREET COURT', icon: '🏙️', desc: 'Casual, funny, meme-heavy', color: '#00ccff' },
  { id: 'shadow', label: 'SHADOW COURT', icon: '⚖️', desc: 'Dramatic & theatrical', color: '#00ff88' },
  { id: 'supreme', label: 'SUPREME COURT', icon: '💀', desc: 'Brutal, merciless, zero humor', color: '#ff3b3b' },
  { id: 'clown', label: 'CLOWN COURT', icon: '🤡', desc: 'Pure chaos & roasting', color: '#ff9900' },
]

const EXAMPLE_CASES = [
  'BonkWifHat: Token with 95% supply in dev wallet, no LP lock, anon team, 10000x claims, launched 2 hours ago.',
  'Project claims to be a "revolutionary DeFi protocol" but the contract has a hidden mint function.',
  'NFT collection raised 50 SOL in mint, then dev wallet sold all holdings 24h later.',
  'Token $GAVEL. Transparent team, liquidity locked 6 months, audit completed, 2000 holders, steady growth.',
]

const LOADING_MESSAGES: Record<CourtMode, string[]> = {
  street: ['Yo, calling the judges fr fr...', 'Hold up, court is setting up...', 'The judges are debating no cap...'],
  shadow: ['Summoning the Shadow Judges...', 'The court deliberates in darkness...', 'Evidence reviewed, verdict imminent...'],
  supreme: ['The Supreme Court convenes...', 'Analyzing with zero mercy...', 'Judgment approaches...'],
  clown: ['THE CLOWN COURT IS IN CHAOS', 'Honk honk, judges are fighting...', 'Absolute mayhem in the chambers...'],
}

const JUDGE_AVATARS = ['/art1.png', '/art2.png', '/art3.png']
const JUDGE_INFO = [
  { name: 'Judge Vex', title: 'The Rug Hunter', color: '#ff3b3b', initial: 'V' },
  { name: 'Judge Cipher', title: 'The Analyst', color: '#00ff88', initial: 'C' },
  { name: 'Judge Mara', title: 'The Defender', color: '#ffcc00', initial: 'M' },
]

export default function RugCourt({ onVerdictReady, onGoToCounsel, onNewCase }: RugCourtProps) {
  const [input, setInput] = useState('')
  const [phase, setPhase] = useState<Phase>('idle')
  const [courtMode, setCourtMode] = useState<CourtMode>('shadow')
  const [trialResult, setTrialResult] = useState<TrialResult | null>(null)
  const [caseId, setCaseId] = useState('')
  const [error, setError] = useState('')
  const [activeJudges, setActiveJudges] = useState<number[]>([])
  const [loadingText, setLoadingText] = useState('')
  const [recentTrials, setRecentTrials] = useState<TrialRecord[]>([])
  const [tokenData, setTokenData] = useState<TokenScanResult | null>(null)
  const [generatingCert, setGeneratingCert] = useState(false)
  const [submitterName, setSubmitterName] = useState('')
  const verdictRef = useRef<HTMLDivElement>(null)

  // Appeal state
  const [appealFiled, setAppealFiled] = useState(false)
  const [showAppealModal, setShowAppealModal] = useState(false)
  const [appealEvidence, setAppealEvidence] = useState('')
  const [appealMode, setAppealMode] = useState<CourtMode>('shadow')
  const [appealResult, setAppealResult] = useState<TrialResult | null>(null)
  const [appealInProgress, setAppealInProgress] = useState(false)

  const fetchRecent = () => {
    getRecentTrials(6).then(data => setRecentTrials(data))
  }
  useEffect(() => { fetchRecent() }, [])

  const handleSubmit = async () => {
    if (!input.trim()) return
    setPhase('judging')
    setError('')
    setTrialResult(null)
    setActiveJudges([])
    setTokenData(null)
    setAppealFiled(false)
    setAppealResult(null)

    let enrichedInput = input
    let scanResult: TokenScanResult | null = null
    let isToken = false
    let tokenSymbol = ''

    // Try to detect and scan Solana CA
    const ca = extractCA(input) || (isSolanaCA(input.trim()) ? input.trim() : null)
    if (ca) {
      setPhase('scanning')
      setLoadingText('Scanning token on-chain...')
      try {
        scanResult = await scanSolanaToken(ca)
        if (scanResult) {
          setTokenData(scanResult)
          enrichedInput = formatScanForPrompt(scanResult) + '\n\nUser description: ' + input
          isToken = true
          tokenSymbol = scanResult.symbol
        }
      } catch { /* continue without scan data */ }
    }

    setPhase('judging')
    const messages = LOADING_MESSAGES[courtMode]
    let msgIdx = 0
    setLoadingText(messages[0])
    const msgInterval = setInterval(() => {
      msgIdx = (msgIdx + 1) % messages.length
      setLoadingText(messages[msgIdx])
    }, 2000)

    setTimeout(() => setActiveJudges([0]), 300)
    setTimeout(() => setActiveJudges([0, 1]), 1200)
    setTimeout(() => setActiveJudges([0, 1, 2]), 2100)

    try {
      const result = await runTrial(enrichedInput, { courtMode })
      clearInterval(msgInterval)
      setTrialResult(result)
      setPhase('complete')
      onVerdictReady(result, input)

      // Save to Supabase
      const id = await saveTrial({
        case_input: input,
        final_verdict: result.finalVerdict,
        final_confidence: result.finalConfidence,
        summary: result.summary,
        sentence: result.sentence,
        judge_vex: result.judges[0] ? { ruling: result.judges[0].ruling, confidence: result.judges[0].confidence, verdict: result.judges[0].verdict } : undefined,
        judge_cipher: result.judges[1] ? { ruling: result.judges[1].ruling, confidence: result.judges[1].confidence, verdict: result.judges[1].verdict } : undefined,
        judge_mara: result.judges[2] ? { ruling: result.judges[2].ruling, confidence: result.judges[2].confidence, verdict: result.judges[2].verdict } : undefined,
        court_mode: courtMode,
        is_token_scan: isToken,
        token_symbol: tokenSymbol || undefined,
        submitter_name: submitterName || undefined,
      })
      setCaseId(id || `local_${Date.now()}`)
      fetchRecent()

      setTimeout(() => verdictRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 500)
    } catch (err: unknown) {
      clearInterval(msgInterval)
      setPhase('idle')
      const message = err instanceof Error ? err.message : 'Unknown error'
      setError(`Trial failed: ${message}. Please try again.`)
    }
  }

  const handleDownloadCertificate = async () => {
    if (!trialResult) return
    setGeneratingCert(true)
    try {
      await generateCertificate(trialResult, input, caseId || getSessionId(), submitterName || undefined)
    } finally {
      setGeneratingCert(false)
    }
  }

  const handleReset = () => {
    setPhase('idle')
    setTrialResult(null)
    setInput('')
    setActiveJudges([])
    setError('')
    setTokenData(null)
    setCaseId('')
    setAppealFiled(false)
    setAppealResult(null)
    onNewCase()
  }

  const handleAppealSubmit = async () => {
    if (!appealEvidence.trim() || !trialResult || !caseId) return
    setAppealInProgress(true)
    const combinedInput = input + '\n\n=== APPEAL: NEW EVIDENCE ===\n' + appealEvidence

    try {
      const result = await runTrial(combinedInput, {
        courtMode: appealMode,
        appealContext: `Verdict was ${trialResult.finalVerdict}. Summary: ${trialResult.summary}`,
      })
      await saveAppeal(caseId, combinedInput, result, appealMode, submitterName || 'Anonymous')
      setAppealResult(result)
      setAppealFiled(true)
      setShowAppealModal(false)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error'
      setError(`Appeal failed: ${message}`)
    } finally {
      setAppealInProgress(false)
    }
  }

  const activeModeConfig = COURT_MODES.find(m => m.id === courtMode)!

  return (
    <div className="rug-court">
      <div className="court-container">
        <div className="court-hero">
          <div className="court-hero-badge">SHADOW COURT TRIBUNAL</div>
          <h2 className="court-hero-title">Bring Your Case Before the Judges</h2>
          <p className="court-hero-sub">
            Paste any token CA, project description, or crypto drama.
            Real on-chain data is auto-fetched for Solana tokens.
          </p>
        </div>

        {phase === 'idle' && (
          <div className="input-section">

            {/* Court Mode Selector */}
            <div className="mode-section">
              <div className="mode-label"><span>SELECT COURT MODE</span></div>
              <div className="mode-grid">
                {COURT_MODES.map(mode => (
                  <button
                    key={mode.id}
                    className={`mode-btn ${courtMode === mode.id ? 'active' : ''}`}
                    style={{ '--mode-color': mode.color } as React.CSSProperties}
                    onClick={() => setCourtMode(mode.id)}
                  >
                    <span className="mode-icon">{mode.icon}</span>
                    <span className="mode-name">{mode.label}</span>
                    <span className="mode-desc">{mode.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Submitter Name */}
            <div className="submitter-name-wrap">
              <label className="submitter-name-label">YOUR NAME (OPTIONAL)</label>
              <input
                type="text"
                className="submitter-name-input"
                placeholder="Anonymous"
                value={submitterName}
                onChange={e => setSubmitterName(e.target.value.slice(0, 32))}
                maxLength={32}
              />
              <span className="submitter-name-hint">
                Displayed on leaderboard if your case ranks
              </span>
            </div>

            {/* Case Input */}
            <div className="input-wrapper">
              <div className="input-label">
                <span>SUBMIT YOUR CASE</span>
                <span className="scan-hint">Paste a Solana CA for live on-chain analysis</span>
              </div>
              <textarea
                className="case-input"
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder={`Enter case details for ${activeModeConfig.label}...\n\nTip: Paste a Solana contract address for automatic on-chain data scan`}
                rows={5}
                maxLength={1000}
              />
              <div className="input-footer">
                <span className="char-count">{input.length}/1000</span>
                {extractCA(input) && (
                  <span className="ca-detected">Solana CA detected — will auto-scan on-chain</span>
                )}
              </div>
            </div>

            <div className="examples-section">
              <div className="examples-label"><span>QUICK EXAMPLES</span></div>
              <div className="examples-grid">
                {EXAMPLE_CASES.map((ex, i) => (
                  <button key={i} className="example-btn" onClick={() => setInput(ex)}>
                    <span className={`example-dot ${i % 2 === 0 ? 'guilty' : 'legit'}`} />
                    <span>{ex.slice(0, 60)}...</span>
                  </button>
                ))}
              </div>
            </div>

            {error && <div className="error-banner"><span>{error}</span></div>}

            <button
              className={`submit-btn ${!input.trim() ? 'disabled' : ''}`}
              style={{ '--mode-color': activeModeConfig.color } as React.CSSProperties}
              onClick={handleSubmit}
              disabled={!input.trim()}
            >
              <span>BRING TO {activeModeConfig.label}</span>
            </button>

            {recentTrials.length > 0 && (
              <div className="recent-cases">
                <div className="recent-label"><span>RECENT CASES</span></div>
                <div className="recent-list">
                  {recentTrials.map((trial, i) => (
                    <div key={trial.id || i} className="recent-item">
                      <div className="recent-case-text">
                        {trial.token_symbol && <span className="token-badge">${trial.token_symbol}</span>}
                        "{trial.case_input?.slice(0, 65)}{(trial.case_input?.length || 0) > 65 ? '...' : ''}"
                      </div>
                      <div className={`verdict-pill ${trial.final_verdict?.toLowerCase()}`}>
                        {trial.final_verdict} {trial.final_confidence}%
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {(phase === 'scanning' || phase === 'judging') && (
          <div className="judging-section">
            {phase === 'scanning' && tokenData === null && (
              <div className="scan-status">
                <div className="scan-pulse" />
                <span>Scanning Solana blockchain...</span>
              </div>
            )}

            {tokenData && <TokenDataCard token={tokenData} />}

            <div className="loading-header">
              <div className="loading-spinner" />
              <span className="loading-text">{loadingText}</span>
            </div>

            <div className="judges-grid">
              {JUDGE_INFO.map((judge, i) => (
                <div key={i} className={`judge-placeholder ${activeJudges.includes(i) ? 'active' : ''}`}
                  style={{ '--judge-color': judge.color } as React.CSSProperties}>
                  <JudgeAvatar index={i} color={judge.color} initial={judge.initial} />
                  {activeJudges.includes(i) && <div className="judge-active-ring" />}
                  <div className="judge-name">{judge.name}</div>
                  <div className="judge-title-text">{judge.title}</div>
                  {activeJudges.includes(i)
                    ? <div className="judge-deliberating"><span /><span /><span /></div>
                    : <div className="judge-waiting">AWAITING...</div>}
                </div>
              ))}
            </div>
            <div className="case-preview">
              <span className="case-preview-label">CASE UNDER REVIEW:</span>
              <span className="case-preview-text">"{input.slice(0, 80)}{input.length > 80 ? '...' : ''}"</span>
            </div>
          </div>
        )}

        {phase === 'complete' && trialResult && (
          <div className="results-section">
            {tokenData && <TokenDataCard token={tokenData} compact />}

            <div className="judges-results-grid">
              {trialResult.judges.map((judge: JudgeResult, i: number) => (
                <JudgeCard key={i} judge={judge} delay={i * 150} index={i} />
              ))}
            </div>

            <div ref={verdictRef}>
              <FinalVerdictCard result={trialResult} courtMode={courtMode} />
            </div>

            {/* Appeal result */}
            {appealResult && (
              <div className="appeal-result-card">
                <div className="appeal-result-header">RE-TRIAL RESULT</div>
                <div className="judges-results-grid">
                  {appealResult.judges.map((judge: JudgeResult, i: number) => (
                    <JudgeCard key={`appeal-${i}`} judge={judge} delay={i * 150} index={i} />
                  ))}
                </div>
                <FinalVerdictCard result={appealResult} courtMode={appealMode} />
              </div>
            )}

            <div className="result-actions">
              <button className="action-btn counsel-btn" onClick={onGoToCounsel}>
                <span>SHADOW COUNSEL</span>
              </button>
              {!appealFiled && (
                <button className="action-btn appeal-btn" onClick={() => setShowAppealModal(true)}>
                  <span>REQUEST RE-TRIAL</span>
                </button>
              )}
              <button
                className="action-btn cert-btn"
                onClick={handleDownloadCertificate}
                disabled={generatingCert}
              >
                <span>{generatingCert ? 'GENERATING...' : 'MINT CERTIFICATE'}</span>
              </button>
              <button
                className="action-btn share-btn"
                onClick={() => {
                  const text = `Shadow Court Verdict: ${trialResult.finalVerdict} (${trialResult.finalConfidence}% confidence)\n\n"${trialResult.summary}"\n\n@shadowcourtAI #ShadowCourtAI shadowcourt.xyz`
                  window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`, '_blank')
                }}
              >
                <span>SHARE ON X</span>
              </button>
              <button className="action-btn reset-btn" onClick={handleReset}>
                <span>NEW CASE</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Appeal Modal */}
      {showAppealModal && (
        <div className="appeal-modal-overlay" onClick={() => setShowAppealModal(false)}>
          <div className="appeal-modal" onClick={e => e.stopPropagation()}>
            <div className="appeal-modal-title">FILE FOR RE-TRIAL</div>
            <div className="appeal-modal-body">
              <div className="submitter-name-wrap">
                <label className="submitter-name-label">YOUR NAME</label>
                <input
                  type="text"
                  className="submitter-name-input"
                  placeholder="Anonymous"
                  value={submitterName}
                  onChange={e => setSubmitterName(e.target.value.slice(0, 32))}
                  maxLength={32}
                />
              </div>
              <div className="appeal-evidence-wrap">
                <label className="submitter-name-label">NEW EVIDENCE OR ARGUMENT</label>
                <textarea
                  className="case-input"
                  value={appealEvidence}
                  onChange={e => setAppealEvidence(e.target.value)}
                  placeholder="Present your new evidence..."
                  rows={4}
                  maxLength={500}
                />
                <div className="char-count">{appealEvidence.length}/500</div>
              </div>
              <div className="appeal-mode-wrap">
                <label className="submitter-name-label">COURT MODE</label>
                <div className="appeal-mode-grid">
                  {COURT_MODES.map(mode => (
                    <button
                      key={mode.id}
                      className={`appeal-mode-btn ${appealMode === mode.id ? 'active' : ''}`}
                      style={{ '--mode-color': mode.color } as React.CSSProperties}
                      onClick={() => setAppealMode(mode.id)}
                    >
                      <span>{mode.icon}</span>
                      <span>{mode.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="appeal-modal-actions">
              <button
                className="action-btn appeal-submit-btn"
                onClick={handleAppealSubmit}
                disabled={!appealEvidence.trim() || appealInProgress}
              >
                {appealInProgress ? 'SUBMITTING...' : 'SUBMIT APPEAL'}
              </button>
              <button className="action-btn appeal-cancel-btn" onClick={() => setShowAppealModal(false)}>
                CANCEL
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Judge Avatar (art images with fallback) ──
function JudgeAvatar({ index, color, initial }: { index: number; color: string; initial: string }) {
  const [imgError, setImgError] = useState(false)
  return (
    <div className="judge-avatar-wrap">
      {!imgError ? (
        <img
          src={JUDGE_AVATARS[index]}
          alt={JUDGE_INFO[index].name}
          className="judge-avatar-img"
          style={{ borderColor: color }}
          onError={() => setImgError(true)}
        />
      ) : (
        <div className="judge-avatar-fallback" style={{ borderColor: color, color }}>
          {initial}
        </div>
      )}
    </div>
  )
}

// ── Token Data Card ──
function TokenDataCard({ token, compact = false }: { token: TokenScanResult; compact?: boolean }) {
  const riskColor = token.riskScore > 70 ? '#ff3b3b' : token.riskScore > 40 ? '#ffcc00' : '#00ff88'

  const fmtPrice = (v: number | null) => {
    if (v === null) return 'N/A'
    return v < 0.001 ? v.toExponential(2) : v.toFixed(6)
  }
  const fmtUsd = (v: number | null) => {
    if (v === null) return 'N/A'
    if (v >= 1e6) return `$${(v / 1e6).toFixed(2)}M`
    return `$${(v / 1e3).toFixed(1)}K`
  }

  return (
    <div className={`token-data-card ${compact ? 'compact' : ''}`}>
      <div className="tdc-header">
        <div className="tdc-identity">
          <span className="tdc-symbol">${token.symbol}</span>
          {token.pairUrl && (
            <a href={token.pairUrl} target="_blank" rel="noopener noreferrer" className="tdc-link">
              View on DexScreener
            </a>
          )}
        </div>
        <div className="tdc-risk" style={{ color: riskColor, borderColor: `${riskColor}40` }}>
          <span className="risk-score">{token.riskScore}</span>
          <span className="risk-label">RISK SCORE</span>
        </div>
      </div>

      {!compact && (
        <div className="tdc-metrics">
          <Metric label="PRICE" value={`$${fmtPrice(token.priceUsd)}`} />
          <Metric label="24H CHANGE" value={token.priceChange24h !== null ? `${token.priceChange24h > 0 ? '+' : ''}${token.priceChange24h.toFixed(1)}%` : 'N/A'}
            color={token.priceChange24h !== null ? (token.priceChange24h > 0 ? '#00ff88' : '#ff3b3b') : undefined} />
          <Metric label="MARKET CAP" value={fmtUsd(token.marketCap)} />
          <Metric label="LIQUIDITY" value={fmtUsd(token.liquidityUsd)}
            color={token.liquidityUsd !== null ? (token.liquidityUsd < 10000 ? '#ff3b3b' : token.liquidityUsd < 50000 ? '#ffcc00' : '#00ff88') : undefined} />
          <Metric label="24H TXNS" value={token.buys24h !== null && token.sells24h !== null ? `${token.buys24h}B / ${token.sells24h}S` : 'N/A'} />
          <Metric label="24H VOL" value={fmtUsd(token.volume24h)} />
        </div>
      )}

      <div className="tdc-signals">
        {token.riskFlags.map((flag, i) => (
          <span key={i} className={`signal-tag ${token.riskScore > 70 ? 'high' : token.riskScore > 40 ? 'medium' : 'low'}`}>
            {flag}
          </span>
        ))}
      </div>
    </div>
  )
}

function Metric({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="metric">
      <span className="metric-label">{label}</span>
      <span className="metric-value" style={{ color: color || 'var(--text-bright)' }}>{value}</span>
    </div>
  )
}

// ── Judge Result Card ──
function JudgeCard({ judge, delay, index }: { judge: JudgeResult; delay: number; index: number }) {
  const verdictColor = judge.verdict === 'GUILTY' ? '#ff3b3b' : judge.verdict === 'LEGIT' ? '#00ff88' : '#ffcc00'
  return (
    <div className="judge-card" style={{ '--judge-color': judge.color, '--verdict-color': verdictColor, animation: `waveIn 0.5s ease ${delay}ms both` } as React.CSSProperties}>
      <div className="judge-card-header">
        <JudgeAvatar index={index} color={judge.color} initial={JUDGE_INFO[index]?.initial || '?'} />
        <div className="judge-card-info">
          <div className="judge-card-name" style={{ color: judge.color }}>{judge.judge}</div>
          <div className="judge-card-title">{judge.title}</div>
        </div>
        <div className={`verdict-pill ${judge.verdict.toLowerCase()}`}>{judge.verdict}</div>
      </div>
      <div className="judge-card-ruling">
        <span className="ruling-quote">"</span>{judge.ruling}<span className="ruling-quote">"</span>
      </div>
      <div className="judge-card-confidence">
        <span className="confidence-label">CONFIDENCE</span>
        <div className="confidence-bar-wrap">
          <div className="confidence-bar-fill" style={{ width: `${judge.confidence}%`, background: verdictColor }} />
        </div>
        <span className="confidence-value" style={{ color: verdictColor }}>{judge.confidence}%</span>
      </div>
    </div>
  )
}

// ── Final Verdict Card ──
function FinalVerdictCard({ result, courtMode }: { result: TrialResult; courtMode: CourtMode }) {
  const verdictColor = result.finalVerdict === 'GUILTY' ? '#ff3b3b' : result.finalVerdict === 'LEGIT' ? '#00ff88' : '#ffcc00'
  const verdictGlow = result.finalVerdict === 'GUILTY' ? 'rgba(255,59,59,0.3)' : result.finalVerdict === 'LEGIT' ? 'rgba(0,255,136,0.3)' : 'rgba(255,204,0,0.3)'
  const modeConfig = COURT_MODES.find(m => m.id === courtMode)!

  return (
    <div className="final-verdict-card" style={{ '--verdict-color': verdictColor, '--verdict-glow': verdictGlow } as React.CSSProperties}>
      <div className="final-verdict-header">
        <div className="final-verdict-divider" />
        <span className="final-verdict-label">{modeConfig.icon} {modeConfig.label} FINAL RULING</span>
        <div className="final-verdict-divider" />
      </div>
      <div className="verdict-stamp-container">
        <VerdictStamp verdict={result.finalVerdict} color={verdictColor} />
      </div>
      <div className="final-confidence">
        <span className="final-confidence-label">COURT CONFIDENCE</span>
        <div className="final-confidence-bar">
          <div className="final-confidence-fill" style={{ width: `${result.finalConfidence}%`, background: `linear-gradient(90deg, ${verdictColor}80, ${verdictColor})` }} />
        </div>
        <span className="final-confidence-value" style={{ color: verdictColor }}>{result.finalConfidence}%</span>
      </div>
      {result.summary && (
        <div className="final-summary">
          <p className="final-summary-text">{result.summary}</p>
        </div>
      )}
      {result.sentence && (
        <div className="final-sentence">
          <div className="sentence-header"><span>COURT ORDER</span></div>
          <p className="sentence-text">{result.sentence}</p>
        </div>
      )}
    </div>
  )
}
